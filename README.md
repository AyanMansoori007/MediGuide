# MediGuide — Local AI Symptom-to-Treatment Assistant

MediGuide is a fully local, chat-driven web application that takes a
free-text description of a user's symptoms, classifies the most likely
condition using a Scikit-learn text-classification pipeline, and returns a
structured, clinical-style report — predicted condition, statistical
confidence, and mapped treatment guidance — through a live two-panel
dashboard.

> **Status: ✅ Complete and fully functional.**
> The Flask ML backend and React/Tailwind frontend are wired together and
> tested end-to-end.

The app is built as a fully local, chat-driven dashboard: a Flask REST API
serves a locally trained ML model, and a React frontend renders a
two-panel "AI health companion" chat experience. No cloud services,
external APIs, or internet connection are required at runtime — everything
runs entirely on a personal computer, offline.

> **Disclaimer:** MediGuide is a portfolio / educational project. It does
> not provide real medical diagnoses and should never be used as a
> substitute for professional healthcare advice.

---

## Features

- **Conversational triage** — a humanized AI companion guides the user
  through describing symptoms in natural language, chat-style, with
  quick-start suggestion chips.
- **Local ML inference** — a `TfidfVectorizer` + `LogisticRegression`
  pipeline classifies free-text symptom descriptions across 20 common
  conditions, trained on ~1,200 synthesized records, entirely on CPU with
  no internet dependency (holds ~99% accuracy on a held-out test split).
- **Keyword extraction** — uses spaCy for NLP-based keyword extraction when
  available, with an automatic string-matching fallback so the app never
  breaks due to an optional dependency.
- **Dynamic clinical report** — a live-updating panel showing the predicted
  condition, confidence score (with visual bar), severity-based color
  coding, alternative possibilities, recommended actions, OTC suggestions,
  and red-flag warning signs to seek professional care.
- **Zero external dependencies at runtime** — the entire app, model
  included, runs completely offline once dependencies are installed.

---

## Tech Stack

| Layer      | Technology                                                     |
|------------|-----------------------------------------------------------------|
| ML / Data  | Python, Scikit-learn (`TfidfVectorizer`, `LogisticRegression`)  |
| Backend    | Flask, Flask-CORS, spaCy (optional)                             |
| Frontend   | React 19, Vite, Tailwind CSS v4                                 |
| Data store | Local JSON payload (`treatments.json`) — no database needed     |

---

## Project Structure

```
MediGuide/
├── backend/
│   ├── train_model.py       # Builds, trains, and exports the ML pipeline
│   ├── app.py                # Flask API (/api/predict, /api/health, /api/conditions)
│   ├── treatments.json       # Condition -> treatment guidance mapping
│   └── requirements.txt
│
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       └── components/
│           └── MediGuideDashboard.jsx   # Chat panel + clinical report panel
│
└── README.md
```

---

## Setup & Run Locally

**Backend**

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate      # Windows
# source .venv/bin/activate  # macOS/Linux

pip install -r requirements.txt
python train_model.py        # trains and saves model.pkl + vectorizer.pkl
python app.py                # runs on http://localhost:5000
```

**Frontend** (in a separate terminal)

```bash
cd frontend
npm install
npm run dev                  # runs on http://localhost:5173
```

Open `http://localhost:5173` in your browser. The Vite dev server proxies
`/api` requests directly to the Flask backend, so no manual CORS or URL
configuration is needed.

---

## API Endpoints

| Method | Route             | Description                                          |
|--------|-------------------|-------------------------------------------------------|
| GET    | `/api/health`     | Liveness check + model/spaCy status                   |
| POST   | `/api/predict`    | `{ "text": "..." }` → prediction + treatment report   |
| GET    | `/api/conditions` | List of all conditions the model can classify         |

---

## Author

**Ayan Mansoori**

## License

Personal portfolio / educational project.