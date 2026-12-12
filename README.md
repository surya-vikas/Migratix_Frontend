# Migratex Frontend

Frontend dashboard for preparing Airflow and PySpark pipeline migrations to Databricks Workflows.

## Run locally

Install dependencies with `npm install`, then start the Vite development server with `npm run dev`. The development proxy expects the API at `http://127.0.0.1:8000` by default.

The frontend can analyze and generate migration packages through the API. Local output comparison uses the backend's controlled PySpark verification workflow.

For API setup, the full demonstration walkthrough, architecture, and verification details, see the [Migratex Backend repository](https://github.com/surya-vikas/Migratix_Backend).
