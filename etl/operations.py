"""Payments, service orders and rooms: extracted from `mansio`, validated and loaded into `mansio_dw`.

  fact_payments        one row per payment, with the reservation it belongs to
  fact_service_orders  one row per ordered hotel service
  dim_rooms            one row per room, with its type and guest capacity
"""
import json
from collections.abc import Callable
from dataclasses import dataclass

import pandas as pd
from sqlalchemy import DateTime, Integer, Numeric, String, text

from common import source_engine, warehouse_engine

PAYMENT_STATUSES = ["COMPLETED", "REFUNDED"]
PAYMENT_METHODS = ["CASH", "CARD"]
ORDER_STATUSES = ["PENDING", "IN_PROGRESS", "DELIVERED", "CANCELLED"]
ROOM_STATUSES = ["AVAILABLE", "OCCUPIED", "DIRTY", "CLEANING"]


def split_rejected(df: pd.DataFrame, source: str, key: str, checks: dict[str, pd.Series]) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Splits rows into accepted and rejected. The first failed check is the reason."""
    reason = pd.Series("", index=df.index)
    for code, failed in checks.items():
        reason.loc[failed & (reason == "")] = code
    bad = reason != ""
    rejected = pd.DataFrame({
        "source": source,
        "source_ref": df.loc[bad, key].astype(str),
        "reason": reason[bad],
        "raw_row": [json.dumps({k: str(v) for k, v in row.items()}, ensure_ascii=False)[:1000]
                    for row in df.loc[bad].to_dict("records")],
    })
    return df.loc[~bad].copy(), rejected


def clean_payments(raw: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    df = raw.copy()
    df["amount"] = pd.to_numeric(df["amount"], errors="coerce").astype(float)
    return split_rejected(df, "payments", "payment_id", {
        "bad_amount": df["amount"].isna() | (df["amount"] <= 0),
        "missing_payment_date": df["paid_at"].isna(),
        "unknown_status": ~df["status"].isin(PAYMENT_STATUSES),
        "unknown_method": ~df["method"].isin(PAYMENT_METHODS),
    })


def clean_service_orders(raw: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    df = raw.copy()
    df["unit_price"] = pd.to_numeric(df["unit_price"], errors="coerce").astype(float)
    df["total"] = (df["quantity"] * df["unit_price"]).round(2)
    return split_rejected(df, "service_orders", "order_id", {
        "bad_quantity": df["quantity"] < 1,
        "bad_price": df["unit_price"].isna() | (df["unit_price"] < 0),
        "missing_order_date": df["ordered_at"].isna(),
        "unknown_status": ~df["status"].isin(ORDER_STATUSES),
    })


def clean_rooms(raw: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    return split_rejected(raw.copy(), "rooms", "room_id", {
        "bad_capacity": raw["max_occupancy"] < 1,
        "unknown_status": ~raw["status"].isin(ROOM_STATUSES),
    })


@dataclass(frozen=True)
class Operation:
    name: str
    table: str
    primary_key: str
    sql: str
    clean: Callable[[pd.DataFrame], tuple[pd.DataFrame, pd.DataFrame]]
    types: dict


OPERATIONS = [
    Operation(
        name="payments", table="fact_payments", primary_key="payment_id", clean=clean_payments,
        sql="""
        SELECT p.id AS payment_id, CONCAT('mansio-', i.reservation_id) AS reservation_key,
               p.amount, p.method, p.status, p.paid_at
        FROM Payment p JOIN Invoice i ON i.id = p.invoice_id
        """,
        types={"payment_id": Integer(), "reservation_key": String(32), "amount": Numeric(10, 2),
               "method": String(8), "status": String(16), "paid_at": DateTime()},
    ),
    Operation(
        name="service_orders", table="fact_service_orders", primary_key="order_id", clean=clean_service_orders,
        sql="""
        SELECT o.id AS order_id, CONCAT('mansio-', o.reservation_id) AS reservation_key,
               s.name AS service, c.name AS category, o.quantity, o.unit_price, o.status, o.ordered_at
        FROM ServiceOrders o
        JOIN ExtraService s ON s.id = o.service_id
        JOIN ServiceCategory c ON c.id = s.category_id
        """,
        types={"order_id": Integer(), "reservation_key": String(32), "service": String(191), "category": String(191),
               "quantity": Integer(), "unit_price": Numeric(10, 2), "status": String(16), "ordered_at": DateTime(),
               "total": Numeric(12, 2)},
    ),
    Operation(
        name="rooms", table="dim_rooms", primary_key="room_id", clean=clean_rooms,
        sql="""
        SELECT r.id AS room_id, r.room_number, r.floor, r.status, rt.name AS room_type, rt.max_occupancy
        FROM Room r JOIN RoomType rt ON rt.id = r.room_type_id
        """,
        types={"room_id": Integer(), "room_number": String(191), "floor": Integer(), "status": String(16),
               "room_type": String(191), "max_occupancy": Integer()},
    ),
]


def extract_operation(operation: Operation) -> pd.DataFrame:
    with source_engine().connect() as conn:
        return pd.read_sql(text(operation.sql), conn)


def load_operation(operation: Operation, rows: pd.DataFrame) -> None:
    engine = warehouse_engine()
    rows.to_sql(operation.table, engine, if_exists="replace", index=False, dtype=operation.types, chunksize=2000)
    with engine.begin() as conn:
        conn.execute(text(f"ALTER TABLE {operation.table} ADD PRIMARY KEY ({operation.primary_key})"))
