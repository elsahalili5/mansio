"""The Spark calculations. Each function takes and returns DataFrames, so it can be tested without a database."""
from pyspark.sql import DataFrame, Window
from pyspark.sql import functions as F

HOTEL = "mansio"
PARTNER = "partner"
# Same rule as the Reports page: cancelled bookings and no-shows do not use a room.
OCCUPYING = ["completed", "in_house", "confirmed"]
PEAK_WEEKS_PER_YEAR = 10


def percent(part: F.Column, whole: F.Column) -> F.Column:
    return F.round(100 * part / whole, 1)


def occupying(reservations: DataFrame) -> DataFrame:
    return reservations.where(F.col("status").isin(OCCUPYING))


def hotel_nights(reservations: DataFrame) -> DataFrame:
    """One row per booked night, so a stay over two months counts in both.

    Only the hotel's own bookings: partner bookings are not assigned to a room.
    """
    return (
        occupying(reservations)
        .where(F.col("source") == HOTEL)
        .withColumn("night", F.explode(F.sequence("check_in", F.date_sub("check_out", 1))))
        .withColumn("year", F.year("night"))
        .withColumn("month", F.month("night"))
    )


def monthly_metrics(reservations: DataFrame, payments: DataFrame, rooms: DataFrame) -> DataFrame:
    """Revenue, arrivals, room occupancy and guest capacity use per month."""
    keys = ["year", "month"]
    revenue = (
        payments.where(F.col("status") == "COMPLETED")
        .groupBy(F.year("paid_at").alias("year"), F.month("paid_at").alias("month"))
        .agg(F.sum("amount").alias("revenue"))
    )
    arrivals = (
        occupying(reservations)
        .groupBy(F.year("check_in").alias("year"), F.month("check_in").alias("month"))
        .agg(
            F.count_if(F.col("source") == HOTEL).alias("hotel_arrivals"),
            F.count_if(F.col("source") == PARTNER).alias("partner_arrivals"),
        )
    )
    nights = hotel_nights(reservations).groupBy(*keys).agg(
        F.count("*").alias("booked_nights"), F.sum("guests").alias("guest_nights")
    )
    capacity = rooms.agg(F.count("*").alias("rooms"), F.sum("max_occupancy").alias("guest_places"))
    days = F.dayofmonth(F.last_day(F.make_date("year", "month", F.lit(1))))

    return (
        revenue.join(arrivals, keys, "full")
        .join(nights, keys, "full")
        .fillna(0)
        .crossJoin(F.broadcast(capacity))
        .withColumn("available_nights", F.col("rooms") * days)
        .withColumn("occupancy_pct", percent(F.col("booked_nights"), F.col("available_nights")))
        .withColumn("capacity_pct", percent(F.col("guest_nights"), F.col("guest_places") * days))
        .select(
            *keys, "revenue", "hotel_arrivals", "partner_arrivals", "booked_nights", "available_nights",
            "occupancy_pct", "capacity_pct",
        )
        .orderBy(*keys)
    )


def room_type_occupancy(reservations: DataFrame, rooms: DataFrame) -> DataFrame:
    """How full each room type was per year. A type without bookings shows 0."""
    nights = hotel_nights(reservations)
    booked = nights.groupBy("year", "room_type").agg(F.count("*").alias("booked_nights"))
    types = rooms.groupBy("room_type").agg(F.count("*").alias("rooms"))
    days = F.dayofyear(F.make_date("year", F.lit(12), F.lit(31)))

    return (
        nights.select("year").distinct()
        .crossJoin(types)
        .join(booked, ["year", "room_type"], "left")
        .fillna(0)
        .withColumn("available_nights", F.col("rooms") * days)
        .withColumn("occupancy_pct", percent(F.col("booked_nights"), F.col("available_nights")))
        .select("year", "room_type", "rooms", "booked_nights", "available_nights", "occupancy_pct")
        .orderBy("year", F.desc("occupancy_pct"))
    )


def peak_weeks(reservations: DataFrame) -> DataFrame:
    """The weeks (Monday to Sunday) with the most arrivals, ranked per year of the Monday."""
    weeks = (
        occupying(reservations)
        .groupBy(F.to_date(F.date_trunc("week", "check_in")).alias("week_start"))
        .agg(F.count("*").alias("arrivals"))
        .withColumn("year", F.year("week_start"))
    )
    by_arrivals = Window.partitionBy("year").orderBy(F.desc("arrivals"), "week_start")

    return (
        weeks.withColumn("week_rank", F.row_number().over(by_arrivals))
        .where(F.col("week_rank") <= PEAK_WEEKS_PER_YEAR)
        .select("year", "week_rank", "week_start", "arrivals")
        .orderBy("year", "week_rank")
    )
