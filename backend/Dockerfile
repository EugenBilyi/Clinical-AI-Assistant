FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
COPY requirements-dev.txt .
ARG INSTALL_DEV=false
RUN if [ "$INSTALL_DEV" = "true" ]; then \
        pip install --no-cache-dir -r requirements-dev.txt; \
    else \
        pip install --no-cache-dir -r requirements.txt; \
    fi

COPY alembic.ini .
COPY migrations ./migrations
COPY src ./src

EXPOSE 8000

CMD ["uvicorn", "clinical_ai.main:app", "--app-dir", "src", "--host", "0.0.0.0", "--port", "8000"]

