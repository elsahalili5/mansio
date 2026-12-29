import random
from datetime import date, timedelta

from model import cancellation_model

SCHEMA = (
    "source_ref string, source string, status string, nights int, lead_days int, guests int, meal_plan string, "
    "is_weekend_checkin int, room_type string, season string, check_in date, is_cancelled int, booked_value double"
)
TODAY = date(2026, 7, 1)


def bookings(count):
    """Past bookings where only an early booking raises the chance of a cancellation."""
    rng = random.Random(1)
    rows = []
    for number in range(count):
        early = rng.random() < 0.5
        cancelled = rng.random() < (0.5 if early else 0.05)
        rows.append((
            str(number), "mansio", "cancelled" if cancelled else "completed", rng.randint(1, 5), 100 if early else 5,
            rng.randint(1, 3), rng.choice([None, "Half Board"]), rng.randint(0, 1), rng.choice(["Standard", "Suite"]),
            "spring", TODAY - timedelta(days=1 + rng.randint(0, 300)), int(cancelled), 0.0 if cancelled else 500.0,
        ))
    return rows


def upcoming(ref, lead_days, room_type="Standard", source="mansio", status="confirmed"):
    return (ref, source, status, 2, lead_days, 2, None, 0, room_type, "summer", TODAY + timedelta(days=5), 0, 100.0)


def test_model_learns_that_early_bookings_are_risky(spark):
    rows = bookings(1200) + [
        upcoming("9001", 100), upcoming("9002", 5), upcoming("9003", 5, room_type="New type"),
        upcoming("9004", 100, source="partner"), upcoming("9005", 100, status="in_house"),
    ]
    result = cancellation_model(spark.createDataFrame(rows, SCHEMA), TODAY)

    report = result["spark_model_report"].first()
    # The outcome is partly random, so a score near 1 would mean the model sees something it should not.
    assert 0.7 < report["auc"] < 0.9
    assert report["train_bookings"] + report["test_bookings"] == 1200
    risks = {row["reservation_id"]: row["risk"] for row in result["spark_cancellation_risk"].collect()}
    assert risks == {9001: "high", 9002: "low", 9003: "low"}
    factors = {row["factor"]: row["odds_ratio"] for row in result["spark_model_factors"].collect()}
    assert factors["Booked 30 days earlier"] > 1.5
    assert 0.7 < factors["One more night"] < 1.4


def test_no_model_without_enough_cancellations(spark):
    assert cancellation_model(spark.createDataFrame(bookings(40), SCHEMA), TODAY) is None
