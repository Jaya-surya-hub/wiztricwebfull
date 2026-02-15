# Wiztric Technologies - Solar PV Monitoring System

A high-performance, real-time Solar PV monitoring platform with predictive analytics and automated reporting.

## 🚀 Quick Start

### 1. Prerequisites
- Python 3.9+
- Node.js 16+
- Docker & Docker Compose (optional)

### 2. Backend Setup
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## ⚙️ Configuration (Environment Variables)

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | SQLAlchemy DB URL | `sqlite+aiosqlite:///./solar.db` |
| `SECRET_KEY` | JWT Signing Key | `dev-secret` |
| `SIMULATOR_ENABLED` | Enable live data simulator | `true` |
| `SIMULATOR_SPEED` | Simulation tick speed | `1.0` |
| `ENVIRONMENT` | App environment (dev/prod) | `dev` |

## 🛠️ Tech Stack
- **Backend**: FastAPI, SQLAlchemy (Async), Pydantic, structlog
- **Frontend**: React, TypeScript, Tailwind CSS, Recharts, Lucide
- **Analytics**: Scikit-learn (Health/Forecast modules)
- **Database**: SQLite (Dev) / PostgreSQL (Prod ready)

## 📊 Key Features
- **Real-time Monitoring**: Live 5-minute interval data streaming via SSE.
- **Advanced Dashboard**: Plant performance, environmental metrics, and live charts.
- **Reporting**: Automated weekly and manual CSV exports.
- **Multi-tenancy**: Tenant-safe data isolation and plant management.
- **Predictive Analytics**: Plant health scoring and generation forecasting.

## 📁 Project Structure
- `/backend/app`: Core API and logic
  - `/routes`: API endpoints (Auth, Data, Analytics)
  - `/simulator`: Advanced solar generation simulator
  - `/ml`: Machine learning models for health and forecasting
- `/frontend/src`: React application
  - `/pages`: Dashboard, Generation, Reports, Weather, Performance
  - `/context`: Auth and Global state
