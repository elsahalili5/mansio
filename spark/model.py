"""Machine learning with Spark MLlib: how likely is an upcoming booking to be cancelled?

Logistic regression, because its probabilities can be explained factor by factor.

Only facts known when the guest books are used. Left out on purpose:
  booked_value   includes services ordered during the stay, so it gives away who arrived
  guest_country  rating guests by nationality is not fair
"""
import math
from datetime import date

from pyspark.ml import Pipeline, PipelineModel
from pyspark.ml.classification import LogisticRegression
from pyspark.ml.evaluation import BinaryClassificationEvaluator
from pyspark.ml.feature import OneHotEncoder, StringIndexer, VectorAssembler
from pyspark.ml.functions import vector_to_array
from pyspark.sql import DataFrame
from pyspark.sql import functions as F

from metrics import HOTEL, percent

TRAIN_SHARE = 0.8
MIN_CANCELLED = 30  # with fewer cancellations in a split, the scores are mostly luck
MEDIUM_RISK = 0.10
HIGH_RISK = 0.20

CATEGORIES = ["room_type", "season"]
# feature: (label, change the effect is given for)
NUMBERS = {
    "lead_days": ("Booked 30 days earlier", 30),
    "nights": ("One more night", 1),
    "guests": ("One more guest", 1),
    "has_meal_plan": ("With a meal plan", 1),
    "is_weekend_checkin": ("Arrives on Friday or Saturday", 1),
}


def with_features(reservations: DataFrame) -> DataFrame:
    return (
        reservations.where(F.col("source") == HOTEL)
        .withColumn("has_meal_plan", F.col("meal_plan").isNotNull().cast("int"))
        .withColumn("label", F.col("is_cancelled").cast("double"))
    )


def train(rows: DataFrame) -> PipelineModel:
    indexed = [f"{name}_index" for name in CATEGORIES]
    encoded = [f"{name}_vector" for name in CATEGORIES]
    return Pipeline(stages=[
        # "keep": a room type the model has not seen must not stop the job.
        StringIndexer(inputCols=CATEGORIES, outputCols=indexed, handleInvalid="keep"),
        OneHotEncoder(inputCols=indexed, outputCols=encoded),
        VectorAssembler(inputCols=[*NUMBERS, *encoded], outputCol="features"),
        LogisticRegression(regParam=0.01),
    ]).fit(rows)


def predict(model: PipelineModel, rows: DataFrame) -> DataFrame:
    probability = F.col("cancel_probability")
    return (
        model.transform(rows)
        .withColumn("cancel_probability", vector_to_array("probability")[1])
        .withColumn("risk", F.when(probability >= HIGH_RISK, "high").when(probability >= MEDIUM_RISK, "medium").otherwise("low"))
    )


def cancellation_model(reservations: DataFrame, today: date) -> dict[str, DataFrame] | None:
    """Trains on older bookings, tests on newer ones, then rates the upcoming ones.

    Returns None when there are too few cancellations to learn from.
    """
    rows = with_features(reservations).cache()
    # An upcoming booking can still be cancelled, so only past arrivals have a known outcome.
    past = rows.where(F.col("check_in") < F.lit(today))
    if past.isEmpty():
        return None
    split_day = past.select(F.percentile_approx(F.unix_date("check_in"), TRAIN_SHARE)).first()[0]
    older = past.where(F.unix_date("check_in") < split_day)
    newer = past.where(F.unix_date("check_in") >= split_day)
    if min(part.where("label = 1").count() for part in (older, newer)) < MIN_CANCELLED:
        return None

    tested = predict(train(older), newer).cache()
    auc = BinaryClassificationEvaluator(metricName="areaUnderROC").evaluate(tested)
    print(f"MODEL     trained on {older.count()} bookings, tested on {tested.count()} newer ones: AUC {auc:.3f}")

    # The test is done, so the final model can learn from every past booking.
    final = train(past)
    weights = final.stages[-1].coefficients
    spark = reservations.sparkSession

    return {
        "spark_model_report": tested.agg(
            F.lit(older.count()).alias("train_bookings"),
            F.count("*").alias("test_bookings"),
            F.min("check_in").alias("test_from"),
            percent(F.sum("label"), F.count("*")).alias("cancel_pct"),
            F.lit(round(auc, 3)).alias("auc"),
        ),
        "spark_model_risk_levels": tested.groupBy("risk").agg(
            F.count("*").alias("bookings"),
            F.sum("label").cast("int").alias("cancelled"),
            percent(F.sum("label"), F.count("*")).alias("cancel_pct"),
        ),
        "spark_model_factors": spark.createDataFrame(
            [(label, round(math.exp(float(weights[index]) * step), 2)) for index, (label, step) in enumerate(NUMBERS.values())],
            "factor string, odds_ratio double",
        ),
        "spark_cancellation_risk": predict(
            final, rows.where((F.col("status") == "confirmed") & (F.col("check_in") >= F.lit(today)))
        ).select(
            F.col("source_ref").cast("int").alias("reservation_id"),
            F.round("cancel_probability", 3).alias("cancel_probability"),
            "risk",
        ),
    }
