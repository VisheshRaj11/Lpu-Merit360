FROM python:3.11-slim

# Prevent Python from writing .pyc files and buffer stdout/stderr
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Install system packages required for OpenCV and Tesseract OCR (English, Hindi, Punjabi)
RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    tesseract-ocr-eng \
    tesseract-ocr-hin \
    tesseract-ocr-pan \
    libgl1 \
    libglib2.0-0 \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy build context cleanly regardless of whether Render Root Directory is '.' or 'backend'
COPY . /tmp/src
RUN if [ -d /tmp/src/backend ]; then cp -r /tmp/src/backend/. /app/; else cp -r /tmp/src/. /app/; fi && rm -rf /tmp/src

# Install Python dependencies
RUN pip install --no-cache-dir -r /app/requirements.txt

# Collect static files for WhiteNoise
RUN python manage.py collectstatic --noinput || true

ENV PORT=8000
EXPOSE 8000

# Start gunicorn immediately and bind Render's $PORT
CMD ["sh", "-c", "gunicorn core.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 2 --threads 4 --timeout 120"]
