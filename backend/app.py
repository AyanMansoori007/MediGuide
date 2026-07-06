"""
MediGuide - app.py
----------------------------------
Lightweight Flask API that serves the trained symptom-classification model.

Endpoints:
    GET  /api/health    -> simple liveness check
    POST /api/predict    -> { "text": "<symptom description>" }
                            returns predicted condition, confidence,
                            top alternative conditions, and structured
                            treatment guidance.

Run:
    python app.py
    (listens on http://localhost:5000)
"""

import json
import os
import pickle
import re

from flask import Flask, jsonify, request
from flask_cors import CORS

# --------------------------------------------------------------------------
# Optional spaCy keyword extraction. Falls back to a plain regex/string
# tokenizer if spaCy or its English model isn't installed, so the app never
# hard-crashes just because of an optional NLP dependency.
# --------------------------------------------------------------------------
NLP = None
try:
    import spacy

    try:
        NLP = spacy.load("en_core_web_sm")
    except OSError:
        NLP = None  # model not downloaded; fallback tokenizer will be used
except ImportError:
    NLP = None

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "model.pkl")
VECTORIZER_PATH = os.path.join(BASE_DIR, "vectorizer.pkl")
TREATMENTS_PATH = os.path.join(BASE_DIR, "treatments.json")

# A small "medical stopword-safe" keyword bank used by the fallback matcher.
# It's intentionally simple: it just verifies the input text contains
# some plausible symptom-shaped language before we bother the model,
# and it's also used to surface "matched keywords" back to the UI.
SYMPTOM_KEYWORD_HINTS = [
    "pain", "ache", "fever", "cough", "nausea", "vomit", "fatigue", "tired",
    "dizzy", "dizziness", "rash", "itch", "swelling", "congestion", "sore",
    "throat", "headache", "chills", "breath", "wheeze", "cramp", "diarrhea",
    "burning", "thirst", "urination", "chest", "heartburn", "restless",
    "sleep", "insomnia", "anxious", "anxiety", "worry", "weight", "cold",
    "hot", "sweat", "blurred", "vision", "numb", "stiff",
]

app = Flask(__name__)
CORS(app)  # full CORS compliance for the local React dev server


def load_artifacts():
    if not (os.path.exists(MODEL_PATH) and os.path.exists(VECTORIZER_PATH)):
        raise FileNotFoundError(
            "model.pkl / vectorizer.pkl not found. Run `python train_model.py` first."
        )
    with open(MODEL_PATH, "rb") as f:
        model = pickle.load(f)
    with open(VECTORIZER_PATH, "rb") as f:
        vectorizer = pickle.load(f)
    with open(TREATMENTS_PATH, "r") as f:
        treatments = json.load(f)
    return model, vectorizer, treatments


model, vectorizer, treatments_db = load_artifacts()
print(f"[MediGuide] Loaded model with {len(model.classes_)} conditions.")
print(f"[MediGuide] spaCy keyword extraction: {'enabled' if NLP else 'fallback mode'}")


def extract_keywords(text: str):
    """
    Basic keyword filtering step described in the spec: uses spaCy if
    available to pull out noun chunks / relevant tokens, otherwise falls
    back to simple string matching against SYMPTOM_KEYWORD_HINTS.
    """
    text_lower = text.lower()

    if NLP is not None:
        doc = NLP(text_lower)
        keywords = set()
        for chunk in doc.noun_chunks:
            cleaned = chunk.text.strip()
            if len(cleaned) > 2:
                keywords.add(cleaned)
        for token in doc:
            if not token.is_stop and not token.is_punct and len(token.text) > 2:
                keywords.add(token.text)
        matched_hints = [h for h in SYMPTOM_KEYWORD_HINTS if h in text_lower]
        return sorted(keywords)[:12], matched_hints

    # Fallback: plain string/regex matching, no external NLP dependency.
    words = re.findall(r"[a-zA-Z]+", text_lower)
    matched_hints = [h for h in SYMPTOM_KEYWORD_HINTS if h in text_lower]
    keywords = sorted(set(w for w in words if len(w) > 3))[:12]
    return keywords, matched_hints


def build_report(text: str):
    keywords, matched_hints = extract_keywords(text)

    vec = vectorizer.transform([text.lower()])
    probabilities = model.predict_proba(vec)[0]

    # Rank all conditions by predicted probability, descending.
    ranked = sorted(
        zip(model.classes_, probabilities), key=lambda pair: pair[1], reverse=True
    )

    top_condition, top_confidence = ranked[0]
    alternatives = [
        {"condition": cond, "confidence": round(float(conf), 4)}
        for cond, conf in ranked[1:4]
    ]

    treatment_info = treatments_db.get(top_condition, {
        "summary": "No detailed guidance available for this condition yet.",
        "severity": "unknown",
        "recommended_actions": [],
        "otc_suggestions": [],
        "seek_help_if": [],
    })

    return {
        "input_text": text,
        "matched_keywords": matched_hints if matched_hints else keywords,
        "prediction": {
            "condition": top_condition,
            "confidence": round(float(top_confidence), 4),
        },
        "alternatives": alternatives,
        "treatment": treatment_info,
        "disclaimer": (
            "MediGuide is an educational demo and does not provide medical "
            "diagnoses. Please consult a licensed healthcare professional "
            "for any real health concerns."
        ),
    }


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "model_loaded": model is not None,
        "conditions_supported": len(model.classes_),
        "spacy_enabled": NLP is not None,
    })


@app.route("/api/predict", methods=["POST"])
def predict():
    payload = request.get_json(silent=True) or {}
    text = (payload.get("text") or "").strip()

    if not text:
        return jsonify({"error": "Please provide symptom text in the 'text' field."}), 400

    if len(text) < 3:
        return jsonify({"error": "Please describe your symptoms in a bit more detail."}), 400

    try:
        report = build_report(text)
        return jsonify(report), 200
    except Exception as exc:  # keep the demo resilient
        return jsonify({"error": f"Prediction failed: {str(exc)}"}), 500


@app.route("/api/conditions", methods=["GET"])
def list_conditions():
    """Utility endpoint the frontend can use to show example chips/suggestions."""
    return jsonify({"conditions": sorted(model.classes_.tolist())})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)