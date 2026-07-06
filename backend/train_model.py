"""
MediGuide - train_model.py
----------------------------------
Builds a lightweight symptom -> condition text classifier.

Pipeline:  TfidfVectorizer -> LogisticRegression

The training data is a mock symptom corpus, generated at run time from a
hand-authored "symptom bank" for 20 conditions. Each condition has a set of
core symptom phrases; we combine them (with light shuffling + partial
subsets + a few noisy phrasings) to synthesize ~1,201 short symptom
narratives, similar to what a real triage dataset (e.g. a cleaned version
of the public "Disease-Symptom" Kaggle datasets) would look like.

This keeps the script:
  - fully offline (no downloads)
  - CPU-instant to train (< 2 seconds)
  - deterministic (fixed random seed)

Run:
    python train_model.py

Outputs:
    model.pkl        -> trained LogisticRegression classifier
    vectorizer.pkl   -> fitted TfidfVectorizer
"""

import json
import pickle
import random
from itertools import combinations

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

RANDOM_SEED = 42
random.seed(RANDOM_SEED)
np.random.seed(RANDOM_SEED)

# --------------------------------------------------------------------------
# 1. Symptom bank: 20 conditions, each with core + secondary symptom phrases
#    and a handful of natural-language "carrier" templates used to turn a
#    bag of symptom phrases into something resembling free-text input.
# --------------------------------------------------------------------------

SYMPTOM_BANK = {
    "Common Cold": {
        "core": ["runny nose", "sneezing", "sore throat", "mild cough", "nasal congestion"],
        "secondary": ["watery eyes", "mild headache", "low energy", "scratchy throat"],
    },
    "Influenza": {
        "core": ["high fever", "body aches", "chills", "fatigue", "dry cough"],
        "secondary": ["headache", "sweating", "sore throat", "loss of appetite"],
    },
    "Migraine": {
        "core": ["throbbing headache", "sensitivity to light", "nausea", "sensitivity to sound"],
        "secondary": ["blurred vision", "dizziness", "vomiting", "aura before headache"],
    },
    "Tension Headache": {
        "core": ["dull headache", "pressure around head", "neck stiffness", "scalp tenderness"],
        "secondary": ["mild fatigue", "irritability", "shoulder tightness"],
    },
    "Gastroenteritis": {
        "core": ["diarrhea", "stomach cramps", "nausea", "vomiting"],
        "secondary": ["low fever", "dehydration", "loss of appetite", "bloating"],
    },
    "Acid Reflux (GERD)": {
        "core": ["heartburn", "acid regurgitation", "chest burning after eating", "sour taste in mouth"],
        "secondary": ["bloating", "difficulty swallowing", "chronic cough at night"],
    },
    "Allergic Rhinitis": {
        "core": ["sneezing", "itchy eyes", "nasal congestion", "runny nose"],
        "secondary": ["itchy throat", "watery eyes", "postnasal drip"],
    },
    "Asthma": {
        "core": ["shortness of breath", "wheezing", "chest tightness", "persistent cough"],
        "secondary": ["difficulty breathing at night", "fatigue during exercise"],
    },
    "Bronchitis": {
        "core": ["persistent cough with mucus", "chest discomfort", "mild fever", "fatigue"],
        "secondary": ["wheezing", "sore throat", "shortness of breath"],
    },
    "Pneumonia": {
        "core": ["high fever", "cough with phlegm", "chest pain when breathing", "shortness of breath"],
        "secondary": ["chills", "fatigue", "rapid breathing", "sweating"],
    },
    "Urinary Tract Infection": {
        "core": ["burning sensation while urinating", "frequent urination", "cloudy urine", "pelvic pain"],
        "secondary": ["lower back pain", "strong urge to urinate", "mild fever"],
    },
    "Iron-Deficiency Anemia": {
        "core": ["fatigue", "pale skin", "shortness of breath", "dizziness"],
        "secondary": ["cold hands and feet", "brittle nails", "rapid heartbeat"],
    },
    "Type 2 Diabetes": {
        "core": ["excessive thirst", "frequent urination", "fatigue", "blurred vision"],
        "secondary": ["slow healing wounds", "increased hunger", "unexplained weight loss"],
    },
    "Hypertension": {
        "core": ["headache", "dizziness", "blurred vision", "chest discomfort"],
        "secondary": ["nosebleeds", "shortness of breath", "fatigue"],
    },
    "Hypothyroidism": {
        "core": ["fatigue", "weight gain", "cold intolerance", "dry skin"],
        "secondary": ["hair thinning", "constipation", "muscle weakness", "low mood"],
    },
    "Contact Dermatitis": {
        "core": ["itchy skin rash", "redness", "skin swelling", "burning sensation on skin"],
        "secondary": ["blistering", "dry cracked skin", "localized pain"],
    },
    "Conjunctivitis": {
        "core": ["red eyes", "itchy eyes", "watery eyes", "eye discharge"],
        "secondary": ["gritty feeling in eyes", "swollen eyelids", "sensitivity to light"],
    },
    "Sinusitis": {
        "core": ["facial pain and pressure", "nasal congestion", "thick nasal discharge", "reduced smell"],
        "secondary": ["headache", "cough", "fatigue", "tooth pain"],
    },
    "Anxiety Disorder": {
        "core": ["excessive worry", "restlessness", "rapid heartbeat", "difficulty concentrating"],
        "secondary": ["muscle tension", "trouble sleeping", "shortness of breath", "sweating"],
    },
    "Insomnia": {
        "core": ["difficulty falling asleep", "waking up frequently at night", "daytime fatigue", "irritability"],
        "secondary": ["difficulty concentrating", "waking too early", "low energy during the day"],
    },
}

CONDITIONS = list(SYMPTOM_BANK.keys())
assert len(CONDITIONS) == 20, "Expected exactly 20 conditions"

CARRIER_TEMPLATES = [
    "I have been experiencing {symptoms}.",
    "For the past few days I've had {symptoms}.",
    "Patient reports {symptoms}.",
    "I'm dealing with {symptoms} lately.",
    "Lately I feel {symptoms}.",
    "My main symptoms are {symptoms}.",
    "I woke up with {symptoms}.",
    "I've noticed {symptoms} since yesterday.",
    "Complaining of {symptoms}.",
    "{symptoms} is what I'm going through right now.",
]


def join_symptoms(phrases):
    """Join a list of symptom phrases into a natural comma/and list."""
    phrases = list(phrases)
    if len(phrases) == 1:
        return phrases[0]
    return ", ".join(phrases[:-1]) + " and " + phrases[-1]


def synthesize_dataset(target_size=1201):
    """
    Build a synthetic (text, label) corpus by combining subsets of each
    condition's symptom bank into natural-language sentences.
    """
    rows = []
    per_condition = target_size // len(CONDITIONS)
    remainder = target_size - per_condition * len(CONDITIONS)

    for i, condition in enumerate(CONDITIONS):
        bank = SYMPTOM_BANK[condition]
        all_symptoms = bank["core"] + bank["secondary"]
        n_samples = per_condition + (1 if i < remainder else 0)

        # Pre-build all possible core subsets (size 2..len(core)) so we get
        # variety without ever drifting into another condition's symptoms.
        core_subsets = []
        for r in range(2, len(bank["core"]) + 1):
            core_subsets.extend(combinations(bank["core"], r))

        for _ in range(n_samples):
            core_choice = list(random.choice(core_subsets))
            random.shuffle(core_choice)

            # Occasionally mix in 1 secondary symptom for realism.
            if random.random() < 0.6 and bank["secondary"]:
                core_choice.append(random.choice(bank["secondary"]))

            template = random.choice(CARRIER_TEMPLATES)
            text = template.format(symptoms=join_symptoms(core_choice))
            rows.append((text.lower(), condition))

    random.shuffle(rows)
    return rows


def main():
    print("Synthesizing mock symptom dataset...")
    dataset = synthesize_dataset(target_size=1201)
    texts = [t for t, _ in dataset]
    labels = [c for _, c in dataset]

    print(f"Total records: {len(texts)}")
    print(f"Distinct conditions: {len(set(labels))}")

    X_train, X_test, y_train, y_test = train_test_split(
        texts, labels, test_size=0.15, random_state=RANDOM_SEED, stratify=labels
    )

    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=5000,
        sublinear_tf=True,
        stop_words="english",
    )

    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)

    model = LogisticRegression(
        max_iter=1000,
        C=5.0,
        random_state=RANDOM_SEED,
    )
    model.fit(X_train_vec, y_train)

    preds = model.predict(X_test_vec)
    acc = accuracy_score(y_test, preds)
    print(f"\nHold-out accuracy: {acc:.4f}\n")
    print(classification_report(y_test, preds, zero_division=0))

    with open("model.pkl", "wb") as f:
        pickle.dump(model, f)
    with open("vectorizer.pkl", "wb") as f:
        pickle.dump(vectorizer, f)

    # Persist the condition list too, useful for the backend to sanity check
    # that treatments.json stays in sync with the model's label space.
    with open("condition_labels.json", "w") as f:
        json.dump(sorted(set(labels)), f, indent=2)

    print("Saved model.pkl, vectorizer.pkl and condition_labels.json")


if __name__ == "__main__":
    main()