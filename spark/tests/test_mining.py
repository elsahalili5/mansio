from datetime import date

import pytest

from mining import booking_patterns, describe_center, guest_groups, service_demand, service_pairs

RESERVATION_SCHEMA = (
    "reservation_key string, source string, status string, guest_id int, nights int, lead_days int, guests int, "
    "revenue double, season string, room_type string, guest_country string, check_in date, is_cancelled int"
)
ORDER_SCHEMA = "reservation_key string, service string, status string"


def reservation(key, status="completed", source="mansio", guest_id=1, nights=2, lead_days=5, guests=2, revenue=200.0,
                season="summer", check_in=date(2026, 7, 1)):
    return (key, source, status, guest_id, nights, lead_days, guests, revenue, season, "Standard", "Italy", check_in,
            int(status == "cancelled"))


def test_guest_groups_separate_different_guests(spark):
    rows = []
    for guest in range(10):  # families: long, expensive stays, booked early
        rows.append(reservation(f"f{guest}", guest_id=guest, nights=7, lead_days=85 + guest, guests=4, revenue=2100.0))
    for guest in range(10, 30):  # short, cheap, last-minute stays
        rows.append(reservation(f"s{guest}", guest_id=guest, nights=1, lead_days=guest - 10, guests=1, revenue=80.0))
    for guest in range(30, 45):  # regulars
        rows += [reservation(f"r{guest}-{n}", guest_id=guest, lead_days=guest) for n in range(8)]
    rows.append(reservation("x", status="cancelled", guest_id=99))
    groups = guest_groups(
        spark.createDataFrame(rows, RESERVATION_SCHEMA), spark.createDataFrame([], ORDER_SCHEMA)
    ).collect()

    assert sum(group["guests"] for group in groups) == 45  # the guest who only cancelled is not in a group
    families = next(group for group in groups if group["avg_guests"] == 4)
    assert (families["guests"], families["avg_nights"], families["spend_per_night"]) == (10, 7, 300)
    regulars = next(group for group in groups if group["stays"] == 8)
    assert regulars["guests"] == 15
    assert "come back often" in regulars["traits"].lower()


def test_describe_center_uses_the_strongest_traits():
    assert describe_center([0.1, -2.0, 0.6, 1.5, 0, 0]) == "Low spend per night, book early"
    assert describe_center([0.1, 0, 0, 0, 0, 0]) == "Average guests"


def test_service_pairs_lift(spark):
    baskets = {"1": ["Spa", "Taxi"], "2": ["Spa", "Taxi"], "3": ["Breakfast"], "4": ["Breakfast", "Spa"]}
    rows = [(key, service, "DELIVERED") for key, services in baskets.items() for service in services]
    rows += [("1", "Spa", "DELIVERED"), ("3", "Taxi", "CANCELLED")]  # a repeated and a cancelled order change nothing
    pairs = {
        (row["service_a"], row["service_b"]): (row["stays"], row["lift"])
        for row in service_pairs(spark.createDataFrame(rows, ORDER_SCHEMA)).collect()
    }

    assert pairs == {("Spa", "Taxi"): (2, 1.33), ("Breakfast", "Spa"): (1, 0.67)}


def test_service_demand_is_per_100_stays(spark):
    reservations = spark.createDataFrame(
        [
            reservation("1"), reservation("2"), reservation("3", season="winter"),
            reservation("4", status="confirmed"),
        ],
        RESERVATION_SCHEMA,
    )
    orders = spark.createDataFrame([("1", "Spa", "DELIVERED"), ("3", "Spa", "DELIVERED")], ORDER_SCHEMA)
    demand = {
        row["segment"]: row["orders_per_100_stays"]
        for row in service_demand(reservations, orders).where("dimension = 'season'").collect()
    }

    assert demand == {"summer": 50.0, "winter": 100.0}


@pytest.mark.parametrize("lead_days,label", [(7, "0-7 days"), (8, "8-30 days"), (90, "61-90 days"), (91, "Over 90 days")])
def test_booking_patterns_buckets(spark, lead_days, label):
    reservations = spark.createDataFrame(
        [
            reservation("1", lead_days=lead_days),
            reservation("2", lead_days=lead_days, status="cancelled"),
            reservation("3", lead_days=lead_days, status="cancelled", check_in=date(2026, 9, 1)),  # not in the past yet
        ],
        RESERVATION_SCHEMA,
    )
    row = booking_patterns(reservations, date(2026, 8, 1)).where("pattern = 'lead_time'").first()

    assert (row["label"], row["bookings"], row["cancelled"], row["cancel_pct"]) == (label, 2, 1, 50.0)
