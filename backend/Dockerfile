FROM python:3.12-slim

WORKDIR /workspace

# Install runtime dependencies
COPY backend/app/requirements.txt /workspace/backend/app/requirements.txt
RUN pip install --no-cache-dir -r /workspace/backend/app/requirements.txt

# Copy backend code and SQL migrations (db/connection.py auto-applies migrations at startup)
COPY backend/app /workspace/backend/app
COPY database /workspace/database

WORKDIR /workspace/backend/app
EXPOSE 8000

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
