import pandas as pd

from operations import clean_payments, clean_rooms, clean_service_orders

DAY = pd.Timestamp("2026-01-05")


def test_payments_rejects_bad_rows_with_a_reason():
    raw = pd.DataFrame(
        [
            (1, "mansio-1", "120.50", "CARD", "COMPLETED", DAY),
            (2, "mansio-2", "0.00", "CARD", "COMPLETED", DAY),
            (3, "mansio-3", "10.00", "CARD", "COMPLETED", pd.NaT),
            (4, "mansio-4", "10.00", "CHEQUE", "COMPLETED", DAY),
        ],
        columns=["payment_id", "reservation_key", "amount", "method", "status", "paid_at"],
    )
    accepted, rejected = clean_payments(raw)

    assert accepted["amount"].tolist() == [120.5]
    assert dict(zip(rejected["source_ref"], rejected["reason"])) == {
        "2": "bad_amount", "3": "missing_payment_date", "4": "unknown_method",
    }


def test_service_orders_get_a_total():
    raw = pd.DataFrame(
        [
            (1, "mansio-1", "Massage", "Spa", 2, "35.25", "DELIVERED", DAY),
            (2, "mansio-1", "Massage", "Spa", 0, "35.25", "DELIVERED", DAY),
        ],
        columns=["order_id", "reservation_key", "service", "category", "quantity", "unit_price", "status", "ordered_at"],
    )
    accepted, rejected = clean_service_orders(raw)

    assert accepted["total"].tolist() == [70.5]
    assert rejected["reason"].tolist() == ["bad_quantity"]


def test_valid_rooms_are_all_accepted():
    raw = pd.DataFrame(
        [(1, "101", 1, "AVAILABLE", "Standard", 2)],
        columns=["room_id", "room_number", "floor", "status", "room_type", "max_occupancy"],
    )
    accepted, rejected = clean_rooms(raw)

    assert len(accepted) == 1
    assert rejected.empty
