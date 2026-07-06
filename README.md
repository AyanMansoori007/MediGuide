# MediGuide — Local AI Symptom-to-Treatment Assistant (In Progress)

MediGuide is a work-in-progress local web application designed to take a
free-text description of a user's symptoms, classify the most likely
condition using a Scikit-learn text-classification model, and surface a
structured, clinical-style report — predicted condition, statistical
confidence, and mapped treatment guidance.

> **Status: 🚧 In development — not yet fully functional.**
> The backend (ML model + Flask API) and frontend (React + Tailwind UI)
> exist as separate pieces and are currently being wired together and
> tested. This repo reflects active, ongoing work.

The intended design is a fully local, chat-driven dashboard: a Flask API
serves a locally trained ML model, and a React frontend renders a
two-panel "AI health companion" chat experience. No cloud services,
external APIs, or internet connection are required at runtime — everything
is meant to run entirely on a personal computer, offline.

> **Disclaimer:** MediGuide is a portfolio / educational project. It does
> not provide real medical diagnoses and should never be used as a
> substitute for professional healthcare advice.



## Planned Features

- **Conversational triage** — an AI companion guides the user through
  describing symptoms in natural language, chat-style.
- **Local ML inference** — a `TfidfVectorizer` + `LogisticRegression`
  pipeline classifies free text across 20 common conditions, entirely on
  CPU, with no internet dependency.
- **Dynamic clinical report** — a live-updating panel intended to show the
  predicted condition, confidence score, severity level, recommended
  actions, OTC suggestions, and red-flag warning signs.
- **Zero external dependencies at runtime** — once fully set up, the app
  should work completely offline.

---

## Tech Stack

| Layer      | Technology                                              |
|------------|-----------------------------------------------------------|
| ML / Data  | Python, Scikit-learn (`TfidfVectorizer`, `LogisticRegression`) |
| Backend    | Flask, Flask-CORS                                          |
| Frontend   | React, Vite, Tailwind CSS                                  |
| Data store | Local JSON payload (`treatments.json`) — no database needed |

---

## Project Structure

```
MediGuide/
├── backend/
│   ├── train_model.py       # Builds & exports the ML pipeline
│   ├── app.py                # Flask API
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
│       └── components/       # UI components (in progress)
│
└── README.md
```

---

## Current Progress

- [x] ML training script (`train_model.py`) — builds and trains the model
- [x] Flask backend (`app.py`) with `/api/predict` endpoint
- [x] Treatment data mapping (`treatments.json`)
- [x] Frontend scaffolded with Vite + React + Tailwind
- [ ] Frontend chat/report UI components — in progress
- [ ] Backend and frontend fully connected and tested end-to-end
- [ ] Final polish and demo-ready build

---

## Setup (once complete)

```bash
# Backend
cd backend
pip install -r requirements.txt
python train_model.py
python app.py

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

---

## Author

**Ayan Mansoori**

## License

Personal portfolio / educational project.
