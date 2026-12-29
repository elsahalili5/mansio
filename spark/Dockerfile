FROM python:3.12-slim-bookworm
WORKDIR /app
ENV PYTHONPATH=/app PYTHONUNBUFFERED=1 TZ=UTC

ADD https://repo1.maven.org/maven2/com/mysql/mysql-connector-j/9.4.0/mysql-connector-j-9.4.0.jar /opt/jars/mysql-connector-j.jar
RUN apt-get update \
  && apt-get install -y --no-install-recommends openjdk-17-jre-headless procps \
  && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["python", "job.py"]
