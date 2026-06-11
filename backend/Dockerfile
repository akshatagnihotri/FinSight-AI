FROM python:3.12-slim

WORKDIR /app

# Install system dependencies (needed for PostgreSQL drivers and compilers)
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Copy and install python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code
COPY . .

# Expose port
EXPOSE 8000

# Command will be overridden in docker-compose for dev, but this is the prod default
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
