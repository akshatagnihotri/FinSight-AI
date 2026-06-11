# FinSight AI

> **Transform Bank Statements Into Financial Intelligence**

FinSight AI is a modern, production-ready personal finance intelligence and analytics platform. Users can upload raw bank statement CSV files (supporting HDFC, SBI, ICICI, Axis Bank, and generic layouts) to receive automated expense categorization, Isolation Forest anomaly detection, statistical spending forecasting, and actionable financial advisor insights on a glassmorphic dashboard.

---

## System Architecture

```mermaid
graph TD
    User([User Browser]) -->|React SPA| Frontend[Vite React client]
    Frontend -->|REST APIs + JWT| Backend[FastAPI backend]
    
    subgraph Analytics Pipeline
        Backend -->|1. CSV Normalization| Parser[Statement Parser]
        Parser -->|2. Keyword Matcher| Categorizer[Expense Categorizer]
        Categorizer -->|3. Isolation Forest| OutlierEngine[Anomaly Detector]
        OutlierEngine -->|4. OLS Time-Series| ForecastEngine[Budget Forecaster]
        ForecastEngine -->|5. Advice Rule Engine| Advisor[Financial Advisor]
    end
    
    Backend -->|SQLAlchemy ORM| DB[(PostgreSQL / SQLite)]
    Advisor -->|Write Metrics| DB
```

---

## Tech Stack

*   **Frontend**: React 19, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React
*   **Backend**: FastAPI (Python 3.12+), SQLAlchemy (ORM), Pydantic v2, Pandas, NumPy, Scikit-Learn (Anomaly Detection & Forecasting)
*   **Database**: SQLite (for local development) / PostgreSQL (for production deployments like Supabase)
*   **Authentication**: JWT (JSON Web Tokens) with passlib password hashing
*   **Containers**: Docker & Docker Compose

---

## Core Features

1.  **JWT Authentication**: Secure user registration, sign-in, token validation, password updates, and account teardowns.
2.  **Statement Parser Module**: Accepts CSV uploads and auto-detects bank layouts (HDFC, SBI, ICICI, Axis Bank) based on headers, mapping variables to standardized transaction logs.
3.  **Automatic Categorization**: Groups transaction items into 10 default category buckets (Food, Shopping, Utilities, Travel, Entertainment, Healthcare, Investments, Education, Salary, Miscellaneous) with support for manual overrides.
4.  **Anomaly Detection**: Flags duplicate entries and outliers. Uses Scikit-learn's `IsolationForest` (falling back to standard deviation checks if Scikit-learn is missing) to detect spending spikes.
5.  **ML Forecasting**: Applies Ordinary Least Squares (OLS) linear regression to calculate next month's spending trends and cash reserves, providing lower and upper confidence bounds.
6.  **AI Advisor**: Generates custom warnings and tips (e.g. food budget spike alerts, savings multipliers, and lifestyle ratios) based on monthly transaction summaries.
7.  **Interactive Dashboards**: Visualizes spending velocity, category distributions, income vs expense comparatives, cash flow paths, and top merchants using Recharts.

---

## Database Schema

```mermaid
erDiagram
    USERS ||--o{ TRANSACTIONS : owns
    USERS ||--o{ PREDICTIONS : receives
    USERS ||--o{ ANOMALIES : owns
    USERS ||--o{ INSIGHTS : receives
    TRANSACTIONS ||--|| ANOMALIES : flags
    
    USERS {
        int id PK
        string full_name
        string email UNIQUE
        string password_hash
        datetime created_at
    }
    TRANSACTIONS {
        int id PK
        int user_id FK
        date date
        string description
        float debit_amount
        float credit_amount
        float balance
        string category
        string bank_name
        boolean is_anomaly
        float anomaly_score
        string anomaly_reason
        datetime created_at
    }
    CATEGORIES {
        int id PK
        string name UNIQUE
        string display_name
        string color
        string keywords
        datetime created_at
    }
    PREDICTIONS {
        int id PK
        int user_id FK
        date forecast_date
        string category
        float predicted_amount
        float lower_bound
        float upper_bound
        datetime created_at
    }
    ANOMALIES {
        int id PK
        int transaction_id FK
        int user_id FK
        float risk_score
        string reason
        datetime created_at
    }
    INSIGHTS {
        int id PK
        int user_id FK
        string type
        string content
        string severity
        datetime created_at
    }
```

---

## REST API Reference

| Method | Endpoint | Description | Auth Required |
| :--- | :--- | :--- | :---: |
| **POST** | `/api/v1/auth/register` | Register a new user account | No |
| **POST** | `/api/v1/auth/login` | Login with credentials and receive a JWT token | No |
| **GET** | `/api/v1/auth/me` | Fetch active user profile details | Yes |
| **PUT** | `/api/v1/auth/me` | Update name or email details | Yes |
| **PUT** | `/api/v1/auth/me/change-password` | Update account password | Yes |
| **DELETE** | `/api/v1/auth/me` | Permanently tear down user account and cascades | Yes |
| **POST** | `/api/v1/transactions/upload` | Upload CSV bank statements to parse and analyze | Yes |
| **GET** | `/api/v1/transactions` | Query and filter transaction explorer logs | Yes |
| **GET** | `/api/v1/transactions/{id}` | Retrieve single transaction details | Yes |
| **PUT** | `/api/v1/transactions/{id}/category` | Override transaction category manually | Yes |
| **DELETE** | `/api/v1/transactions/{id}` | Delete a single transaction | Yes |
| **GET** | `/api/v1/dashboard/summary` | Fetch summary KPI metrics for active month | Yes |
| **GET** | `/api/v1/dashboard/charts` | Retrieve structured data feeds for Recharts widgets | Yes |
| **GET** | `/api/v1/forecast` | Retrieve predictive budget models | Yes |
| **GET** | `/api/v1/anomalies` | Retrieve flagged anomaly logs | Yes |
| **GET** | `/api/v1/insights` | Retrieve AI Financial Advisor recommendations | Yes |

---

## Local Development Guide

### Prerequisites
*   Node.js v18+ & npm
*   Python 3.10+

### 1. Setup Backend
1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Create and activate a virtual environment:
    ```bash
    python -m venv venv
    # On Windows:
    .\venv\Scripts\activate
    # On macOS/Linux:
    source venv/bin/activate
    ```
3.  Install dependencies:
    ```bash
    pip install -r requirements.txt
    ```
4.  Seed the database (creates default categories, a demo user `demo@finsight.com` with password `demo1234`, 6 months of mock transactions, and sample statement files in the `docs` folder):
    ```bash
    python seed.py
    ```
5.  Start the FastAPI local development server:
    ```bash
    uvicorn app.main:app --reload
    ```
    The API docs will be interactive and available at `http://127.0.0.1:8000/docs`.

### 2. Setup Frontend
1.  Navigate to the frontend directory:
    ```bash
    cd ../frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the local Vite dev server:
    ```bash
    npm run dev
    ```
    The client will load at `http://localhost:5173`. Select **Sign In with Demo Account** on the Login screen to log in immediately and inspect seeded statistics.

---

## Docker Compose Quickstart

Launch the complete multi-service stack (PostgreSQL + FastAPI backend + React Vite Client) with a single command:

```bash
docker-compose up --build
```

*   **Frontend SPA**: `http://localhost:3000`
*   **FastAPI Backend**: `http://localhost:8000`
*   **PostgreSQL**: `localhost:5432`

The Docker environment is configured to run database schema initializations and pre-seed demo data automatically on launch.

---

## Production Cloud Deployment

### Frontend (Vercel)
1.  Deploy the `frontend` subdirectory on Vercel.
2.  Configure the environment variable `VITE_API_URL` pointing to your deployed backend API URL (e.g. `https://your-backend.onrender.com/api/v1`).

### Backend & Database (Render + Supabase)
1.  Provision a PostgreSQL database instance on **Supabase** and obtain the connection URL.
2.  Deploy the `backend` subdirectory on **Render** as a Web Service.
3.  Add the environment variables in your Render panel:
    *   `DATABASE_URL`: `postgresql://...` (your Supabase connection URL)
    *   `JWT_SECRET`: A secure random password key
    *   `ALGORITHM`: `HS256`
