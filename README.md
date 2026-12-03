# LPU Merit360: Intelligent Verification & Multi-Factor Scholarship Engine

![LPU Merit360 Platform Preview](docs/merit360-preview.jpg)

**LPU Merit360** is an enterprise-grade admission verification and transparent scholarship recommendation platform built for Lovely Professional University.

---

## 1. Core Architectural Principles
1. **Deterministic Rule Supremacy:** AI extracts, classifies, and explains, but the **final scholarship percentage is ALWAYS computed by a transparent, auditable Python rules engine**. The LLM never computes or alters the final scholarship percentage.
2. **Human-in-the-Loop Safeguard:** Any document with ambiguous confidence (50% - 84%), name discrepancies, or integrity warnings is routed to the **Verification Officer review queue**. AI never makes irreversible low-confidence approvals.
3. **Design Aesthetic (No Emojis):** High-polish executive dark canvas (`#0D0E12`) nested inside a luxury ivory/cream frame (`#F4EFE6`), warm coral/orange primary action buttons (`#FF5722`), floating cream interactive query cards, clean typography, strict `lucide-react` icons, spinners, and event toast notifications.

---

## 2. Technology Stack

- **Frontend:** React 18+ (Vite), Tailwind CSS, Lucide React, React Router v6, Axios, custom Toast notification system.
- **Backend:** Python Django 5.1 with Django REST Framework, JWT authentication (`djangorestframework-simplejwt`), role-based access control.
- **Database:** MongoDB via **MongoEngine / PyMongo**. Includes an automatic high-fidelity in-memory/mock fallback store so the application runs 100% out of the box in standalone developer mode.
- **Background Task Queue:** Celery 5.7 with Redis as broker/result backend. Configured with synchronous eager fallback (`CELERY_ALWAYS_EAGER = True`) so tasks run synchronously if a separate worker is not started.
- **Real-Time Updates:** Lightweight status polling fallback (`/api/v1/documents/status-polling/`) alongside Django Channels ASGI setup.
- **AI & Automation:** LangGraph with Google Gemini (`gemini-2.5-flash` for multimodal extraction & Policy RAG, `gemini-embedding-001` for vector search) + local OCR (PyTesseract, OpenCV sharpness/deskewing, Pillow).
- **Cloud Deployment:** Containerized Django API deployed on Render (`https://lpu-merit360.onrender.com`) and React/Vite frontend configured for Vercel (`frontend/vercel.json`).

---

## 3. User Roles & Demo Credentials

| Role | Email | Password | Primary Capabilities |
| :--- | :--- | :--- | :--- |
| **Student** | `student@lpu.in` | `StudentPass123` | Complete application, upload documents with SHA-256 hash checks, track verification, view itemized scholarship breakdown, use what-if simulator, chat with policy AI. |
| **Verification Officer** | `officer@lpu.in` | `OfficerPass123` | Inspect flagged/medium-confidence documents side-by-side with original scan, view AI flag summaries, approve or reject with mandatory remarks. |
| **University Admin** | `admin@lpu.in` | `AdminPass123` | View executive analytics (velocity, top rejections, scholarship bands), edit versioned scholarship rule slabs in real time, index policy documents, browse immutable audit logs. |

---

## 4. Module A: LangGraph 8-Node Verification Pipeline

The verification pipeline is implemented as an explicit LangGraph state graph in `backend/ai/graph.py`:

```
Uploaded Document 
  → Node 1: Intake & Classification (MIME & size check)
  → Node 2: Preprocessing (OpenCV deskew, contrast normalization)
  → Node 3: Text Extraction (Gemini Multimodal + PyTesseract local OCR)
  → Node 4: Cross-Validation (Candidate name fuzzy match, DOB match, marks arithmetic validation)
  → Node 5: Integrity Checks (SHA-256 duplicate collision detection across applicants, facial match)
  → Node 6: Authenticity Lookup (DigiLocker PKI certificate signature verification)
  → Node 7: Confidence Scoring (Weighted aggregate confidence score 0 - 100%)
  → Node 8: Routing Decision
       ├── HIGH (≥ 85% & 0 flags) → AUTO-VERIFIED
       ├── MEDIUM (50% - 84% or discrepancy) → SENT TO OFFICER REVIEW QUEUE
       └── LOW (< 50% or critical fail) → AUTO-REJECTED WITH REASON
```

---

## 5. Module B: Deterministic Multi-Factor Rules Engine

Inputs evaluated:
- **LPUNEST / Entrance Exam Score:** Slab 1 (≥90: 50%), Slab 2 (80-89.9: 40%), Slab 3 (70-79.9: 30%), Slab 4 (60-69.9: 20%).
- **Class 12th Board Marks:** Distinction (≥95%: +15%), Honors (90-94.9%: +10%), First Class (80-89.9%: +5%).
- **Family Income Assistance:** EWS (≤ ₹2.5 Lakhs: +10%), Middle Income (≤ ₹5.0 Lakhs: +5%).
- **Sports & Cultural Excellence:** International (+25%), National (+15%), State (+10%), District (+5%).
- **Special Categories:** Defense personnel ward (+5%), Single girl child / Orphan (+5%).
- **Institutional Ceiling Cap:** Maximum permissible cumulative waiver capped at **60%**.

---

## 6. Setup & Execution Instructions

### Prerequisites
- Python 3.10+ (Tested on Python 3.13)
- Node.js 18+ (Tested on Node v20)
- (Optional) Docker for live MongoDB and Redis instances.

### 1. Database & Cache Services (Docker)
```bash
docker-compose up -d
```
*(If Docker is not running, the application will automatically activate its internal MongoMock database and eager Celery execution seamlessly).*

### 2. Backend Setup
```bash
# Create and activate virtual environment
python -m venv venv
.\venv\Scripts\activate   # On Windows
# source venv/bin/activate # On Linux/macOS

# Install dependencies
pip install -r backend/requirements.txt

# Run seed command to populate demo accounts, rules, and synthetic documents
python backend/seed_data.py

# Run backend tests
pytest backend/tests/

# Start Django backend server
python backend/manage.py runserver 127.0.0.1:8000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run build    # Verify production build
npm run dev      # Start dev server on http://127.0.0.1:5173
```

---

## 7. Assumptions & Known Limitations
1. **DigiLocker & Board Verification:** Implemented behind a clean `DigiLockerAuthenticityService` interface, clearly labeled as a simulated verification service in compliance with project requirements.
2. **Biometric Face Match:** Implemented behind `FaceMatchService` comparing ID proof and passport photo landmarks with a simulated service interface.
3. **Scholarship Policy:** Seeded with sample LPU-style multi-factor slabs, labeled in the UI as *"assumed sample policy, replace with official LPU rules"*. Admin can edit all slabs in real time.
