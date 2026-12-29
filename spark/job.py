"""Mansio Spark job: reads the warehouse filled by the ETL and writes the analytics back to it.

INPUT   mansio_dw: fact_reservations, fact_payments, fact_service_orders, dim_rooms
OUTPUT  mansio_dw, replaced on every run:
          metrics.py: spark_monthly_metrics, spark_room_type_occupancy, spark_peak_weeks
          mining.py:  spark_guest_groups, spark_service_pairs, spark_service_demand, spark_booking_patterns
          model.py:   spark_model_report, spark_model_risk_levels, spark_model_factors, spark_cancellation_risk
        mansio_dw: spark_runs (one row added per run)

Run:    docker compose run --rm spark      (after the ETL)
"""
import os
import time
from datetime import date, datetime, timezone
from urllib.parse import unquote, urlsplit

from pyspark.sql import DataFrame, SparkSession
from pyspark.sql import functions as F

from metrics import monthly_metrics, peak_weeks, room_type_occupancy
from mining import booking_patterns, guest_groups, service_demand, service_pairs
from model import cancellation_model

WAREHOUSE_DB = "mansio_dw"
MYSQL_JAR = "/opt/jars/mysql-connector-j.jar"
READ_PARTITIONS = 4


def jdbc_options() -> dict[str, str]:
    url = urlsplit(os.environ["DATABASE_URL"])
    return {
        "url": f"jdbc:mysql://{url.hostname}:{url.port or 3306}/{WAREHOUSE_DB}"
               "?allowPublicKeyRetrieval=true&useSSL=false&connectionTimeZone=UTC&rewriteBatchedStatements=true",
        "driver": "com.mysql.cj.jdbc.Driver",
        "user": unquote(url.username or ""),
        "password": unquote(url.password or ""),
    }


def main() -> None:
    started = time.perf_counter()
    options = jdbc_options()
    spark = (
        SparkSession.builder.appName("mansio-analytics")
        .master("local[*]")
        .config("spark.jars", MYSQL_JAR)
        .config("spark.sql.session.timeZone", "UTC")
        .config("spark.sql.shuffle.partitions", "4")  # the default of 200 is for a big cluster
        .config("spark.ui.showConsoleProgress", "false")
        .getOrCreate()
    )
    spark.sparkContext.setLogLevel("WARN")

    def read(table: str) -> DataFrame:
        return spark.read.format("jdbc").options(**options, dbtable=table).load()

    def write(df: DataFrame, table: str, mode: str = "overwrite") -> None:
        df.write.format("jdbc").options(**options, dbtable=table).mode(mode).save()

    # Reservations are read in parallel, one slice of check-in dates per task.
    first, last = read("fact_reservations").agg(F.min("check_in"), F.max("check_in")).first()
    if first is None:
        raise SystemExit("fact_reservations is empty. Add data and run the ETL first.")
    reservations = (
        spark.read.format("jdbc")
        .options(**options, dbtable="fact_reservations", partitionColumn="check_in",
                 lowerBound=str(first), upperBound=str(last), numPartitions=READ_PARTITIONS)
        .load()
        .cache()
    )
    payments = read("fact_payments").cache()
    rooms = read("dim_rooms").cache()
    orders = read("fact_service_orders").cache()

    today = date.today()
    results = {
        "spark_monthly_metrics": monthly_metrics(reservations, payments, rooms),
        "spark_room_type_occupancy": room_type_occupancy(reservations, rooms),
        "spark_peak_weeks": peak_weeks(reservations),
        "spark_guest_groups": guest_groups(reservations, orders),
        "spark_service_pairs": service_pairs(orders),
        "spark_service_demand": service_demand(reservations, orders),
        "spark_booking_patterns": booking_patterns(reservations, today),
    }
    model_results = cancellation_model(reservations, today)
    if model_results is None:
        print("MODEL     skipped: too few past cancellations to learn from")
    else:
        results |= model_results
    for table, df in results.items():
        df.cache()
        write(df, table)
        print(f"WRITE     {WAREHOUSE_DB}.{table}: {df.count()} rows")

    seconds = round(time.perf_counter() - started, 1)
    run = [(datetime.now(timezone.utc), spark.version, reservations.count(), payments.count(), seconds)]
    write(
        spark.createDataFrame(
            run, "run_at timestamp, spark_version string, reservations_read long, payments_read long, seconds double"
        ),
        "spark_runs",
        mode="append",
    )
    print(f"DONE      {seconds}s")
    spark.stop()


if __name__ == "__main__":
    main()
