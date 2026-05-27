from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from transformers import pipeline
import torch

app = FastAPI(title="AI Writing Studio API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Model loading (lazy, loaded on first request) ──────────────────────────────
_models = {}

def get_model(key: str):
    if key not in _models:
        print(f"[INFO] Loading model: {key}")
        if key == "summarizer":
            _models[key] = pipeline("summarization", model="facebook/bart-large-cnn")
        elif key == "sentiment":
            _models[key] = pipeline("sentiment-analysis", model="distilbert-base-uncased-finetuned-sst-2-english")
        elif key == "classifier":
            _models[key] = pipeline("zero-shot-classification", model="facebook/bart-large-mnli")
        elif key == "translator":
            _models[key] = pipeline("translation_en_to_hi", model="Helsinki-NLP/opus-mt-en-hi")
        elif key == "ner":
            _models[key] = pipeline("ner", model="dslim/bert-base-NER", aggregation_strategy="simple")
    return _models[key]


# ── Request / Response Schemas ─────────────────────────────────────────────────
class TextRequest(BaseModel):
    text: str

class ClassifyRequest(BaseModel):
    text: str
    labels: list[str] = ["Technology", "Politics", "Sports", "Science", "Business", "Entertainment", "Health"]


# ── Health check ───────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {"status": "ok", "message": "AI Writing Studio API is running"}


# ── 1. Summarization ───────────────────────────────────────────────────────────
@app.post("/summarize")
def summarize(req: TextRequest):
    if len(req.text.split()) < 30:
        raise HTTPException(status_code=400, detail="Text too short to summarize (need at least 30 words).")
    try:
        model = get_model("summarizer")
        result = model(req.text, max_length=150, min_length=40, do_sample=False)
        return {"summary": result[0]["summary_text"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── 2. Sentiment Analysis ──────────────────────────────────────────────────────
@app.post("/sentiment")
def sentiment(req: TextRequest):
    try:
        model = get_model("sentiment")
        result = model(req.text[:512])
        label = result[0]["label"]
        score = round(result[0]["score"] * 100, 1)
        return {"label": label, "score": score}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── 3. Zero-shot Classification ────────────────────────────────────────────────
@app.post("/classify")
def classify(req: ClassifyRequest):
    try:
        model = get_model("classifier")
        result = model(req.text[:512], candidate_labels=req.labels)
        return {
            "labels": result["labels"],
            "scores": [round(s * 100, 1) for s in result["scores"]]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── 4. Translation (English → Hindi) ──────────────────────────────────────────
@app.post("/translate")
def translate(req: TextRequest):
    try:
        model = get_model("translator")
        result = model(req.text[:512])
        return {"translated": result[0]["translation_text"]}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── 5. Named Entity Recognition ───────────────────────────────────────────────
@app.post("/ner")
def ner(req: TextRequest):
    try:
        model = get_model("ner")
        entities = model(req.text[:512])
        result = [
            {
                "word": e["word"],
                "entity": e["entity_group"],
                "score": round(e["score"] * 100, 1),
                "start": e["start"],
                "end": e["end"]
            }
            for e in entities
        ]
        return {"entities": result, "text": req.text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
