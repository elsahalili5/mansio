from datetime import date, datetime
from decimal import Decimal

import pytest
from pyspark.sql import SparkSession

from metrics import monthly_metrics, peak_weeks, room_type_occupancy


@pytest.fixture(scope="module")
def spark():
    session = (
        SparkSession.builder.master("local[2]")
        .config("spark.sql.session.timeZone", "UTC")
        .config("spark.sql.shuffle.partitions", "2")
        .getOrCreate()
    )
    yield session
    session.stop()


@pytest.fixture(scope="module")
def reservations(spark):
    return spark.createDataFrame(
        [
            ("mansio", "completed", "Standard", date(2026, 1, 30), date(2026, 2, 2), 2),  # 2 nights Jan, 1 Feb
            ("mansio", "confirmed", "Standard", date(2026, 2, 10), date(2026, 2, 11), 1),
            ("mansio", "cancelled", "Standard", date(2026, 2, 10), date(2026, 2, 20), 2),
            ("mansio", "no_show", "Standard", date(2026, 2, 10), date(2026, 2, 20), 2),
            ("partner", "completed", "Suite", date(2026, 2, 12), date(2026, 2, 14), 2),
        ],
        "source string, status string, room_type string, check_in date, check_out date, guests int",
    )


@pytest.fixture(scope="module")
def rooms(spark):
    return spark.createDataFrame([("Standard", 2), ("Suite", 4)], "room_type string, max_occupancy int")


def test_monthly_metrics(spark, reservations, rooms):
    payments = spark.createDataFrame(
        [
            (Decimal("100.10"), "COMPLETED", datetime(2026, 1, 31, 23, 59)),
            (Decimal("50.20"), "COMPLETED", datetime(2026, 1, 1)),
            (Decimal("999.00"), "REFUNDED", datetime(2026, 1, 15)),
        ],
        "amount decimal(10,2), status string, paid_at timestamp",
    )
    january, february = monthly_metrics(reservations, payments, rooms).collect()

    assert january["revenue"] == Decimal("150.30")
    assert (january["hotel_arrivals"], january["partner_arrivals"]) == (1, 0)
    assert (january["booked_nights"], january["available_nights"]) == (2, 62)
    assert january["occupancy_pct"] == 3.2  # 2 / 62
    assert january["capacity_pct"] == 2.2  # 4 guest nights / (6 places * 31 days)

    assert february["revenue"] == 0
    assert (february["hotel_arrivals"], february["partner_arrivals"]) == (1, 1)
    assert (february["booked_nights"], february["available_nights"]) == (2, 56)


def test_room_type_without_hotel_bookings_shows_zero(reservations, rooms):
    rows = {row["room_type"]: row for row in room_type_occupancy(reservations, rooms).collect()}

    assert (rows["Standard"]["booked_nights"], rows["Standard"]["occupancy_pct"]) == (4, 1.1)  # 4 / 365
    assert (rows["Suite"]["booked_nights"], rows["Suite"]["occupancy_pct"]) == (0, 0.0)


def test_peak_weeks_are_ranked_and_skip_cancelled(reservations):
    first, second = peak_weeks(reservations).collect()

    assert (first["week_rank"], first["week_start"], first["arrivals"]) == (1, date(2026, 2, 9), 2)
    assert (second["week_rank"], second["week_start"], second["arrivals"]) == (2, date(2026, 1, 26), 1)
