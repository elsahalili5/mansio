"""Mansio ETL: Extract -> Validate/Transform -> Load.

SOURCES
  1. MySQL database `mansio` (the application database): reservations, invoices, payments,
     service orders, rooms.
  2. CSV file etl/data/external_bookings.csv (export of an external booking platform).
TARGET
  MySQL database `mansio_dw` (analytical database), rebuilt on every run:
    fact_reservations  one clean row per reservation, from both sources
    fact_payments      one clean row per payment (see operations.py)
    fact_service_orders  one clean row per ordered service (see operations.py)
    dim_rooms          one row per room, with type and capacity (see operations.py)
    monthly_summary    bookings, nights, occupancy, revenue, cancellations per month and source
    etl_rejected_rows  every rejected row with the reason
    etl_runs           what each run read, rejected, repaired and loaded

Run:  docker compose run --rm etl      (or: etl/.venv/Scripts/python etl/etl.py)
"""
import json
import time
from datetime import date, datetime

import pandas as pd
from sqlalchemy import Date, DateTime, Integer, Numeric, String, text

from common import DATA_DIR, OUTPUT_DIR, WAREHOUSE_DB, server_engine, source_engine, warehouse_engine
from operations import OPERATIONS, extract_operation, load_operation

CSV_FILE = DATA_DIR / "external_bookings.csv"
MAX_NIGHTS = 60
MAX_REVENUE = 50_000
OCCUPYING = ["completed", "in_house", "confirmed"]  # same rule as the application's report (no cancelled / no-shows)
STATUS_MAP = {  # application status -> common status
    "CHECKED_OUT": "completed", "CHECKED_IN": "in_house", "CONFIRMED": "confirmed",
    "CANCELLED": "cancelled", "NO_SHOW": "no_show",
}
SEASONS = {12: "winter", 1: "winter", 2: "winter", 3: "spring", 4: "spring", 5: "spring",
           6: "summer", 7: "summer", 8: "summer", 9: "autumn", 10: "autumn", 11: "autumn"}


def norm(value: object) -> str:
    """Lower-case text with single spaces: ' Deluxe  ROOM ' -> 'deluxe room'."""
    return " ".join(str(value).split()).casefold() if pd.notna(value) else ""


# --------------------------------------------------------------------------- EXTRACT
def extract_mansio() -> tuple[pd.DataFrame, int, pd.DataFrame]:
    sql = """
    SELECT r.id AS source_id, r.guest_id, r.status, r.check_in_date AS check_in, r.check_out_date AS check_out,
           r.adults, r.children, r.created_at AS booked_at, g.country AS guest_country,
           rt.name AS room_type, rt.max_occupancy, mp.name AS meal_plan,
           i.total AS booked_value,
           COALESCE(it.room, 0) AS room_revenue, COALESCE(it.meal, 0) AS meal_revenue,
           COALESCE(it.services, 0) AS services_revenue, COALESCE(it.discount, 0) AS discount
    FROM Reservation r
    JOIN Guest g ON g.id = r.guest_id
    JOIN Room rm ON rm.id = r.room_id
    JOIN RoomType rt ON rt.id = rm.room_type_id
    LEFT JOIN MealPlan mp ON mp.id = r.meal_plan_id
    LEFT JOIN Invoice i ON i.reservation_id = r.id
    LEFT JOIN (
        SELECT invoice_id,
               SUM(CASE WHEN description LIKE 'Room %' THEN total END) AS room,
               SUM(CASE WHEN description LIKE 'Meal plan:%' THEN total END) AS meal,
               SUM(CASE WHEN order_id IS NOT NULL THEN total END) AS services,
               SUM(CASE WHEN description LIKE 'Children discount%' THEN total END) AS discount
        FROM InvoiceItem GROUP BY invoice_id
    ) it ON it.invoice_id = i.id
    """
    with source_engine().connect() as conn:
        df = pd.read_sql(text(sql), conn)
        rooms = int(conn.execute(text("SELECT COUNT(*) FROM Room")).scalar_one())
        room_types = pd.read_sql(text("SELECT name, max_occupancy FROM RoomType"), conn)
    return df, rooms, room_types


def extract_csv() -> pd.DataFrame:
    return pd.read_csv(CSV_FILE, dtype=str, keep_default_na=False)


# --------------------------------------------------------------------------- VALIDATE / TRANSFORM
def clean_mansio(raw: pd.DataFrame) -> tuple[pd.DataFrame, pd.Series, pd.Series]:
    df = raw.copy()
    df["source"] = "mansio"
    df["reservation_key"] = "mansio-" + df["source_id"].astype(str)
    df["source_ref"] = df["source_id"].astype(str)
    df["status"] = df["status"].map(STATUS_MAP)
    df["guests"] = df["adults"] + df["children"]
    for col in ["check_in", "check_out", "booked_at"]:
        df[col] = pd.to_datetime(df[col])
    for col in ["booked_value", "room_revenue", "meal_revenue", "services_revenue", "discount"]:
        df[col] = pd.to_numeric(df[col]).astype(float)

    reason = pd.Series("", index=df.index)

    def flag(mask: pd.Series, code: str) -> None:
        reason.loc[mask & (reason == "")] = code

    flag(df["status"].isna(), "unknown_status")
    flag(df["check_out"] <= df["check_in"], "checkout_not_after_checkin")
    flag((df["check_out"] - df["check_in"]).dt.days > MAX_NIGHTS, "stay_too_long")
    flag(df["guests"] < 1, "no_guests")
    flag(df["guests"] > df["max_occupancy"], "over_capacity")
    flag(df["booked_value"].isna() | (df["booked_value"] < 0) | (df["booked_value"] > MAX_REVENUE), "bad_price")
    flag(df["source_id"].duplicated(keep="first"), "duplicate_reservation")
    return df, reason, pd.Series(False, index=df.index)


def clean_csv(raw: pd.DataFrame, room_types: pd.DataFrame) -> tuple[pd.DataFrame, pd.Series, pd.Series]:
    df = raw.copy()
    df["source"] = "partner"
    df["source_ref"] = df["booking_ref"].str.strip()
    df["reservation_key"] = df["source_ref"]

    # canonical room type names, matched ignoring case and extra spaces
    canonical = {norm(n): (n, int(c)) for n, c in zip(room_types["name"], room_types["max_occupancy"])}
    key = df["room_type"].map(norm)
    df["room_type_clean"] = key.map(lambda k: canonical[k][0] if k in canonical else None)
    df["max_occupancy"] = key.map(lambda k: canonical[k][1] if k in canonical else None)
    status = df["status"].map(norm)

    # rows that only needed a spelling repair (not rejected): count them
    repaired = ((df["room_type"] != df["room_type_clean"]) & df["room_type_clean"].notna()) | (df["status"] != status)
    df["status"] = status.map({"confirmed": "confirmed", "cancelled": "cancelled"})
    df["room_type"] = df["room_type_clean"]

    df["check_in"] = pd.to_datetime(df["check_in"], format="%Y-%m-%d", errors="coerce")
    df["check_out"] = pd.to_datetime(df["check_out"], format="%Y-%m-%d", errors="coerce")
    df["booked_at"] = pd.to_datetime(df["booked_on"], format="%Y-%m-%d", errors="coerce")
    df["guests"] = pd.to_numeric(df["guests"], errors="coerce")
    df["booked_value"] = pd.to_numeric(df["price_total"], errors="coerce")
    cleaned_country = df["country"].str.strip()
    df["guest_country"] = cleaned_country.where(cleaned_country != "", None)

    reason = pd.Series("", index=df.index)

    def flag(mask: pd.Series, code: str) -> None:
        reason.loc[mask & (reason == "")] = code

    flag(df["source_ref"] == "", "missing_booking_ref")
    flag(df["check_in"].isna() | df["check_out"].isna() | df["booked_at"].isna(), "bad_date_format")
    flag(df["guest_name"].str.strip() == "", "missing_guest_name")
    flag(df["guest_email"].str.strip() == "", "missing_guest_email")
    flag(df["room_type"].isna(), "unknown_room_type")
    flag(df["status"].isna(), "unknown_status")
    flag(df["check_out"] <= df["check_in"], "checkout_not_after_checkin")
    flag((df["check_out"] - df["check_in"]).dt.days > MAX_NIGHTS, "stay_too_long")
    flag(df["booked_value"].isna() | (df["booked_value"] <= 0) | (df["booked_value"] > MAX_REVENUE), "bad_price")
    flag(df["guests"].isna() | (df["guests"] < 1) | (df["guests"] > df["max_occupancy"]), "bad_guest_count_or_over_capacity")
    flag(df["source_ref"].duplicated(keep="first"), "duplicate_booking_ref")
    df["adults"] = df["guests"]
    df["children"] = 0
    df["meal_plan"] = None
    df["guest_id"] = None  # partner guests have no account in the app
    for col in ["room_revenue", "meal_revenue", "services_revenue", "discount"]:
        df[col] = 0.0
    df["room_revenue"] = df["booked_value"]
    return df, reason, repaired


def transform(df: pd.DataFrame) -> pd.DataFrame:
    """Adds the derived columns used by the analysis."""
    today = pd.Timestamp(date.today())
    out = df.copy()
    # An external booking that is still "confirmed" but already finished is a completed stay.
    out.loc[(out["source"] == "partner") & (out["status"] == "confirmed") & (out["check_out"] <= today), "status"] = "completed"
    out["nights"] = (out["check_out"] - out["check_in"]).dt.days
    out["lead_days"] = (out["check_in"].dt.normalize() - out["booked_at"].dt.normalize()).dt.days.clip(lower=0)
    out["is_cancelled"] = (out["status"] == "cancelled").astype(int)
    # Cancelled bookings are refunded; no-shows keep the money.
    out["revenue"] = out["booked_value"].where(out["status"] != "cancelled", 0.0).round(2)
    out["checkin_year"] = out["check_in"].dt.year
    out["checkin_month"] = out["check_in"].dt.month
    out["checkin_dow"] = out["check_in"].dt.dayofweek  # 0 = Monday
    out["is_weekend_checkin"] = out["checkin_dow"].isin([4, 5]).astype(int)  # Friday, Saturday
    out["season"] = out["checkin_month"].map(SEASONS)
    for col in ["check_in", "check_out"]:
        out[col] = out[col].dt.date
    return out


def monthly_summary(fact: pd.DataFrame, rooms: int) -> pd.DataFrame:
    f = fact.copy()
    f["check_in"] = pd.to_datetime(f["check_in"])
    keys = ["source", "checkin_year", "checkin_month"]
    base = f.groupby(keys).agg(
        bookings=("reservation_key", "count"),
        cancellations=("is_cancelled", "sum"),
        revenue=("revenue", "sum"),
        avg_lead_days=("lead_days", "mean"),
        avg_stay_nights=("nights", "mean"),
    ).reset_index()
    base["cancel_rate_pct"] = (100 * base["cancellations"] / base["bookings"]).round(1)

    # booked nights are counted in the month the night happens (stays can cross a month end)
    occ = f[f["status"].isin(OCCUPYING)]
    nights = occ.loc[occ.index.repeat(occ["nights"])].copy()
    nights["night"] = nights["check_in"] + pd.to_timedelta(nights.groupby(level=0).cumcount(), unit="D")
    per_month = nights.groupby(["source", nights["night"].dt.year.rename("checkin_year"),
                                nights["night"].dt.month.rename("checkin_month")]).size().rename("booked_nights").reset_index()
    out = base.merge(per_month, on=keys, how="left").fillna({"booked_nights": 0})
    days = pd.to_datetime(dict(year=out["checkin_year"], month=out["checkin_month"], day=1)).dt.days_in_month
    # Occupancy only makes sense for the hotel's own rooms (the partner file has no room numbers).
    out["occupancy_pct"] = (100 * out["booked_nights"] / (rooms * days)).round(1).where(out["source"] == "mansio")
    out["revenue"] = out["revenue"].round(2)
    out["avg_lead_days"] = out["avg_lead_days"].round(1)
    out["avg_stay_nights"] = out["avg_stay_nights"].round(2)
    out["booked_nights"] = out["booked_nights"].astype(int)
    return out.rename(columns={"checkin_year": "year", "checkin_month": "month"}).sort_values(["source", "year", "month"])


# --------------------------------------------------------------------------- LOAD
FACT_COLUMNS = [
    "reservation_key", "source", "source_ref", "guest_id", "status", "guest_country", "room_type", "meal_plan",
    "check_in", "check_out", "nights", "guests", "children", "booked_at", "lead_days",
    "booked_value", "room_revenue", "meal_revenue", "services_revenue", "discount", "revenue",
    "checkin_year", "checkin_month", "checkin_dow", "is_weekend_checkin", "season", "is_cancelled",
]
FACT_TYPES = {
    "reservation_key": String(32), "source": String(16), "source_ref": String(32), "guest_id": Integer(), "status": String(16),
    "guest_country": String(40), "room_type": String(60), "meal_plan": String(40),
    "check_in": Date(), "check_out": Date(), "nights": Integer(), "guests": Integer(), "children": Integer(),
    "booked_at": DateTime(), "lead_days": Integer(),
    "booked_value": Numeric(10, 2), "room_revenue": Numeric(10, 2), "meal_revenue": Numeric(10, 2),
    "services_revenue": Numeric(10, 2), "discount": Numeric(10, 2), "revenue": Numeric(10, 2),
    "checkin_year": Integer(), "checkin_month": Integer(), "checkin_dow": Integer(),
    "is_weekend_checkin": Integer(), "season": String(10), "is_cancelled": Integer(),
}


def load(fact: pd.DataFrame, summary: pd.DataFrame, rejected: pd.DataFrame, runs: pd.DataFrame) -> None:
    with server_engine().begin() as conn:
        conn.execute(text(f"CREATE DATABASE IF NOT EXISTS {WAREHOUSE_DB} CHARACTER SET utf8mb4"))
    engine = warehouse_engine()
    fact[FACT_COLUMNS].to_sql("fact_reservations", engine, if_exists="replace", index=False, dtype=FACT_TYPES, chunksize=2000)
    summary.to_sql("monthly_summary", engine, if_exists="replace", index=False,
                   dtype={"source": String(16)}, chunksize=500)
    rejected.to_sql("etl_rejected_rows", engine, if_exists="replace", index=False,
                    dtype={"source": String(16), "source_ref": String(32), "reason": String(60), "raw_row": String(1000)})
    runs.to_sql("etl_runs", engine, if_exists="append", index=False)
    with engine.begin() as conn:
        conn.execute(text("ALTER TABLE fact_reservations ADD PRIMARY KEY (reservation_key)"))
        # Indexes for the queries the analysis runs most: by stay date, and by source/status.
        conn.execute(text("CREATE INDEX idx_fact_check_in ON fact_reservations (check_in)"))
        conn.execute(text("CREATE INDEX idx_fact_source_status ON fact_reservations (source, status)"))
        conn.execute(text("CREATE INDEX idx_rejected_reason ON etl_rejected_rows (source, reason)"))


def main() -> None:
    started = time.perf_counter()
    run_time = datetime.now().replace(microsecond=0)

    # 1. Extract
    mansio_raw, rooms, room_types = extract_mansio()
    csv_raw = extract_csv()
    print(f"EXTRACT   mansio database: {len(mansio_raw):>6} rows | external CSV: {len(csv_raw):>6} rows")

    # 2. Validate + transform each source
    parts, rejected_parts, runs = [], [], []
    for name, (df, reason, repaired_mask), raw_len in [
        ("mansio", clean_mansio(mansio_raw), len(mansio_raw)),
        ("partner", clean_csv(csv_raw, room_types), len(csv_raw)),
    ]:
        bad = reason != ""
        repaired = int((repaired_mask & ~bad).sum())  # accepted rows whose spelling was fixed
        rej = df.loc[bad, ["source", "source_ref"]].copy()
        rej["reason"] = reason[bad]
        raw_cols = csv_raw if name == "partner" else mansio_raw
        rej["raw_row"] = [json.dumps({k: str(v) for k, v in row.items()}, ensure_ascii=False)[:1000]
                          for row in raw_cols.loc[bad].to_dict("records")]
        rejected_parts.append(rej)
        parts.append(transform(df.loc[~bad]))
        runs.append({"run_at": run_time, "source": name, "rows_read": raw_len, "rows_rejected": int(bad.sum()),
                     "rows_repaired": repaired, "rows_loaded": int((~bad).sum())})
        print(f"VALIDATE  {name:<8} read {raw_len:>6} | rejected {int(bad.sum()):>4} | repaired {repaired:>3} | accepted {int((~bad).sum()):>6}")
        if bad.any():
            for code, count in reason[bad].value_counts().items():
                print(f"            - {code:<36}{count:>4}")

    operations = []
    for operation in OPERATIONS:
        raw = extract_operation(operation)
        accepted, rej = operation.clean(raw)
        operations.append((operation, accepted))
        rejected_parts.append(rej)
        runs.append({"run_at": run_time, "source": operation.name, "rows_read": len(raw), "rows_rejected": len(rej),
                     "rows_repaired": 0, "rows_loaded": len(accepted)})
        print(f"VALIDATE  {operation.name:<14} read {len(raw):>6} | rejected {len(rej):>4} | accepted {len(accepted):>6}")

    fact = pd.concat(parts, ignore_index=True)
    rejected = pd.concat(rejected_parts, ignore_index=True)
    summary = monthly_summary(fact, rooms)
    runs_df = pd.DataFrame(runs)

    # 3. Load
    load(fact, summary, rejected, runs_df)
    for operation, accepted in operations:
        load_operation(operation, accepted)
        print(f"LOAD      {WAREHOUSE_DB}.{operation.table}: {len(accepted)} rows")
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    rejected.to_csv(OUTPUT_DIR / "rejected_rows.csv", index=False, encoding="utf-8")
    print(f"LOAD      {WAREHOUSE_DB}.fact_reservations: {len(fact)} rows | monthly_summary: {len(summary)} rows "
          f"| etl_rejected_rows: {len(rejected)} rows")
    print(f"          rejected rows also saved to {OUTPUT_DIR / 'rejected_rows.csv'}")
    print(f"DONE      {time.perf_counter() - started:.1f}s")


if __name__ == "__main__":
    main()
