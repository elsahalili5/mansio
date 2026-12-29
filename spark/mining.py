"""Data mining with Spark MLlib: guest groups, services ordered together, service demand and booking patterns."""
from datetime import date

from pyspark.ml.clustering import KMeans, KMeansModel
from pyspark.ml.evaluation import ClusteringEvaluator
from pyspark.ml.feature import StandardScaler, VectorAssembler
from pyspark.ml.fpm import FPGrowth
from pyspark.sql import DataFrame, Window
from pyspark.sql import functions as F

from metrics import HOTEL, occupying, percent

SEED = 42
GROUP_COUNTS = range(3, 7)  # fewer than 3 groups says little, more than 6 is hard to act on
MIN_PAIR_SUPPORT = 0.01  # a pair must appear in at least 1% of the stays with orders
MIN_TRAIT_DISTANCE = 0.5  # in standard deviations from the average guest
MAX_TRAITS = 2

# feature: (label when above average, label when below average)
TRAITS = {
    "stays": ("Come back often", "Few visits"),
    "spend_per_night": ("High spend per night", "Low spend per night"),
    "avg_nights": ("Long stays", "Short stays"),
    "avg_lead_days": ("Book early", "Book late"),
    "avg_guests": ("Larger parties", "Smaller parties"),
    "services_per_stay": ("Order many services", "Order few services"),
}
FEATURES = list(TRAITS)


def active_orders(orders: DataFrame) -> DataFrame:
    return orders.where(F.col("status") != "CANCELLED")


def guest_features(reservations: DataFrame, orders: DataFrame) -> DataFrame:
    """One row per hotel guest. Cancelled bookings and no-shows are not stays."""
    services = active_orders(orders).groupBy("reservation_key").agg(F.count("*").alias("services"))
    return (
        occupying(reservations)
        .where((F.col("source") == HOTEL) & F.col("guest_id").isNotNull())
        .join(services, "reservation_key", "left")
        .fillna(0, ["services"])
        .groupBy("guest_id")
        .agg(
            F.count("*").alias("stays"),
            (F.sum("revenue") / F.sum("nights")).cast("double").alias("spend_per_night"),
            F.avg("nights").alias("avg_nights"),
            F.avg("lead_days").alias("avg_lead_days"),
            F.avg("guests").alias("avg_guests"),
            F.avg("services").alias("services_per_stay"),
            F.sum("revenue").alias("total_spend"),
        )
        .orderBy("guest_id")
        .coalesce(1)  # k-means depends on the row order, so keep it the same on every run
    )


def describe_center(center: list[float]) -> str:
    """Names a group by the features where it is furthest from the average guest (0 = average)."""
    ranked = sorted(zip(FEATURES, center), key=lambda item: -abs(item[1]))
    traits = [TRAITS[feature][0 if value > 0 else 1] for feature, value in ranked if abs(value) >= MIN_TRAIT_DISTANCE]
    return ", ".join(traits[:MAX_TRAITS]).capitalize() or "Average guests"


def guest_groups(reservations: DataFrame, orders: DataFrame) -> DataFrame:
    """Groups similar guests with k-means. The number of groups is the one with the best silhouette score."""
    guests = guest_features(reservations, orders)
    vectors = VectorAssembler(inputCols=FEATURES, outputCol="raw").transform(guests)
    # Without scaling, spend (hundreds) would count more than stays (units).
    scaled = StandardScaler(inputCol="raw", outputCol="features", withMean=True).fit(vectors).transform(vectors).cache()

    evaluator = ClusteringEvaluator(featuresCol="features", metricName="silhouette")
    best: tuple[float, KMeansModel] | None = None
    for count in GROUP_COUNTS:
        model = KMeans(k=count, seed=SEED, featuresCol="features").fit(scaled)
        score = evaluator.evaluate(model.transform(scaled))
        print(f"MINING    guest groups k={count}: silhouette {score:.3f}")
        if best is None or score > best[0]:
            best = (score, model)
    score, model = best

    spark = reservations.sparkSession
    names = spark.createDataFrame(
        [(index, describe_center(center.tolist())) for index, center in enumerate(model.clusterCenters())],
        "prediction int, traits string",
    )
    return (
        model.transform(scaled)
        .groupBy("prediction")
        .agg(
            F.count("*").alias("guests"),
            *[F.round(F.avg(feature), 2).alias(feature) for feature in FEATURES],
            F.sum("total_spend").alias("total_spend"),
        )
        .join(F.broadcast(names), "prediction")
        .withColumn("group_rank", F.row_number().over(Window.orderBy(F.desc("guests"), "prediction")))
        .withColumn("silhouette", F.lit(round(score, 3)))
        .select("group_rank", "traits", "guests", *FEATURES, "total_spend", "silhouette")
        .orderBy("group_rank")
    )


def service_pairs(orders: DataFrame) -> DataFrame:
    """Services ordered during the same stay, found with FP-Growth.

    lift: how many times more often the pair appears than if guests picked services independently (1 = no link).
    """
    baskets = active_orders(orders).groupBy("reservation_key").agg(F.collect_set("service").alias("items")).cache()
    total = baskets.count()
    itemsets = FPGrowth(itemsCol="items", minSupport=MIN_PAIR_SUPPORT).fit(baskets).freqItemsets
    singles = itemsets.where(F.size("items") == 1).select(F.col("items")[0].alias("service"), "freq")
    pairs = itemsets.where(F.size("items") == 2).select(
        F.array_sort("items")[0].alias("service_a"), F.array_sort("items")[1].alias("service_b"),
        F.col("freq").alias("stays"),
    )
    return (
        pairs.join(singles.select(F.col("service").alias("service_a"), F.col("freq").alias("freq_a")), "service_a")
        .join(singles.select(F.col("service").alias("service_b"), F.col("freq").alias("freq_b")), "service_b")
        .withColumn("lift", F.round(F.col("stays") * total / (F.col("freq_a") * F.col("freq_b")), 2))
        .select("service_a", "service_b", "stays", "lift")
        .orderBy(F.desc("lift"), F.desc("stays"))
    )


def service_demand(reservations: DataFrame, orders: DataFrame) -> DataFrame:
    """How often each service is ordered per 100 stays, by season, room type and guest country.

    Per 100 stays, so a busy season does not look like a higher demand per guest.
    """
    # Guests who have not arrived yet cannot have ordered anything.
    stays = reservations.where((F.col("source") == HOTEL) & F.col("status").isin("completed", "in_house"))
    parts = []
    for dimension, column in {"season": "season", "room_type": "room_type", "country": "guest_country"}.items():
        segments = stays.where(F.col(column).isNotNull()).withColumn("segment", F.col(column))
        sizes = segments.groupBy("segment").agg(F.count("*").alias("stays"))
        ordered = (
            active_orders(orders).select("reservation_key", "service")
            .join(segments.select("reservation_key", "segment"), "reservation_key")
            .groupBy("segment", "service").agg(F.count("*").alias("orders"))
        )
        parts.append(
            ordered.join(sizes, "segment")
            .withColumn("orders_per_100_stays", percent(F.col("orders"), F.col("stays")))
            .select(F.lit(dimension).alias("dimension"), "segment", "service", "orders", "stays", "orders_per_100_stays")
        )
    return parts[0].unionByName(parts[1]).unionByName(parts[2]).orderBy("dimension", "segment", "service")


def bucket(column: str, limits: list[tuple[int, str]], last: str) -> F.Column:
    """'<order>|<label>' of the first limit the value fits in."""
    expression = None
    for order, (limit, label) in enumerate(limits):
        value = F.lit(f"{order}|{label}")
        condition = F.col(column) <= limit
        expression = F.when(condition, value) if expression is None else expression.when(condition, value)
    return expression.otherwise(F.lit(f"{len(limits)}|{last}"))


def booking_patterns(reservations: DataFrame, today: date) -> DataFrame:
    """Bookings and cancellation rate by how early guests book, how long they stay and where they come from.

    Only bookings with an arrival date in the past: later ones can still be cancelled.
    """
    past = reservations.where(F.col("check_in") < F.lit(today))
    patterns = {
        "lead_time": bucket("lead_days", [(7, "0-7 days"), (30, "8-30 days"), (60, "31-60 days"), (90, "61-90 days")], "Over 90 days"),
        "stay_length": bucket("nights", [(1, "1 night"), (3, "2-3 nights"), (6, "4-6 nights")], "7 nights or more"),
        "country": F.concat(F.lit("0|"), F.col("guest_country")),
    }
    parts = [
        past.withColumn("bucket", value).where(F.col("bucket").isNotNull())
        .groupBy("bucket")
        .agg(F.count("*").alias("bookings"), F.sum("is_cancelled").alias("cancelled"))
        .select(
            F.lit(pattern).alias("pattern"),
            F.split("bucket", r"\|")[1].alias("label"),
            F.split("bucket", r"\|")[0].cast("int").alias("sort_order"),
            "bookings", "cancelled", percent(F.col("cancelled"), F.col("bookings")).alias("cancel_pct"),
        )
        for pattern, value in patterns.items()
    ]
    return parts[0].unionByName(parts[1]).unionByName(parts[2]).orderBy("pattern", "sort_order", F.desc("bookings"))
