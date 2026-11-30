# POSHANPULSE — Smart Nutrition & Growth Intelligence Platform

> **Tagline:** Every Child. Every Growth Milestone. Every Opportunity.  
> **Problem ID:** TX-HLT-01 (TECHXPRESS Hackathon 2026)  
> **Live Website:** [https://noorfatma160207-dotcom.github.io/poshanpulse/](https://noorfatma160207-dotcom.github.io/poshanpulse/)  
> **Disclaimer:** POSHANPULSE is a hackathon screening and monitoring decision-support prototype. It is **not** a diagnostic medical device or a substitute for qualified clinical assessment.

## Key Capabilities
- **WHO Evidence-Based Growth Monitoring:** Computes WAZ, HAZ, WHZ (0–5 yrs), and BAZ (5–19 yrs) using official WHO LMS tables bundled via `pygrowthstandards` (WHO 2006 Child Growth Standards & WHO 2007 Growth Reference) with recumbent/standing height adjustment conventions.
- **Explainable Rules-Based Nutrition Intelligence:** Transparent rule evaluation answering *"Why was this child flagged?"* with exact inputs, reference standards, Indian food-group guidance, and zero medication/supplement prescriptions.
- **Anemia Screening (WHO 2024 Cutoffs):** RBAC-restricted hemoglobin screening for Healthcare Professionals & Administrators using WHO 2024 age-specific & altitude-adjusted thresholds.
- **Smart Alerts & Follow-up Management:** Automated prioritization, worker assignment, scheduled dates, outcomes, activity history, and simulated notifications.
- **Offline-First PWA & Multilingual UX:** IndexedDB mutation queue with conflict detection, service worker shell caching, English / Hindi / Odia translation switching, and browser Web Speech API voice-assisted entry.
- **PDF & CSV Reporting + Privacy-Safe Community Insights:** Individual child reports via ReportLab and aggregate-only centre analytics.

## Quick Start

### 1. Backend Setup
```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\activate  |  Linux/Mac: source .venv/bin/activate
pip install -r requirements.txt
python init_db.py
uvicorn app.main:app --reload --port 8000
```
API Swagger docs: `http://127.0.0.1:8000/docs`

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
App URL: `http://localhost:5173`

## Fictional Demo Credentials
| Role | Email | Password |
| --- | --- | --- |
| Administrator | `admin@poshanpulse.in` | `Admin@Pulse2026` |
| Anganwadi Worker | `ananya.aww@poshanpulse.in` | `Worker@Pulse2026` |
| School Staff | `rakesh.school@poshanpulse.in` | `School@Pulse2026` |
| Healthcare Professional | `dr.meera@poshanpulse.in` | `Health@Pulse2026` |

## Testing
```bash
cd backend
pytest -v tests/test_poshanpulse.py
```
```bash
cd frontend
npm run build
```
