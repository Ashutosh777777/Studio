# ✦ StudioAI — AI Writing Studio

A full-stack AI application serving 5 Hugging Face NLP models via FastAPI with a React + Vite frontend.

---

## Project Structure

```
ai-writing-studio/
├── backend/
│   ├── app.py             ← FastAPI app with 5 AI endpoints
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx        ← Main React component
│   │   ├── App.css        ← All styles (raw CSS)
│   │   └── main.jsx       ← Entry point
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── README.md
```

---

## AI Models Used

| Endpoint     | Model                                              | Task                    |
|--------------|----------------------------------------------------|-------------------------|
| `/summarize` | `facebook/bart-large-cnn`                          | Text summarization      |
| `/sentiment` | `distilbert-base-uncased-finetuned-sst-2-english`  | Sentiment analysis      |
| `/classify`  | `facebook/bart-large-mnli`                         | Zero-shot classification|
| `/translate` | `Helsinki-NLP/opus-mt-en-hi`                       | English → Hindi         |
| `/ner`       | `dslim/bert-base-NER`                              | Named entity recognition|

---

## Prerequisites

- Python 3.10+
- Node.js 18+
- npm 9+
- ~5 GB disk space (for model downloads)
- 8 GB RAM recommended

---

## ⚡ Setup & Run

### Step 1 — Clone / enter the project

```bash
cd ai-writing-studio
```

### Step 2 — Set up the Python backend

```bash
# Navigate to backend
cd backend

# Create a virtual environment
python -m venv venv

# Activate it
# On macOS/Linux:
source venv/bin/activate
# On Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### Step 3 — Run the backend

```bash
# Still inside backend/ with venv active
uvicorn app:app --reload --port 8000
```

You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
```

Visit http://localhost:8000 — you should see `{"status":"ok","message":"AI Writing Studio API is running"}`

> **Note:** Models are downloaded from Hugging Face on first use (~1–5 min per model depending on your internet). They are cached locally afterward.

---

### Step 4 — Set up the React frontend

Open a **new terminal window/tab**:

```bash
# From project root
cd frontend

# Install dependencies
npm install

# Start the dev server
npm run dev
```

You should see:
```
  VITE v5.x  ready in xxx ms
  ➜  Local:   http://localhost:5173/
```

---

### Step 5 — Open the app

Go to **http://localhost:5173** in your browser.

---

## Using the App

1. Pick a tool from the left sidebar (Summarize, Sentiment, Classify, Translate, Entities)
2. Paste or type your text in the main input area
3. Click **Run [Tool Name]**
4. The first call to each tool will download the model (~30–60 seconds)
5. Subsequent calls are fast

### Tips
- **Summarize**: needs at least 30 words of input
- **Classify**: automatically suggests 7 topic categories
- **Translate**: converts English text to Hindi script
- **Entities**: highlights people (red), organizations (teal), locations (yellow), misc (purple)

---

## Deployment

### Backend → Render.com (free)
1. Push to GitHub
2. Create a new **Web Service** on Render
3. Root directory: `backend`
4. Build command: `pip install -r requirements.txt`
5. Start command: `uvicorn app:app --host 0.0.0.0 --port $PORT`

### Frontend → Vercel (free)
1. Push to GitHub
2. Import project on Vercel
3. Root directory: `frontend`
4. Build command: `npm run build`
5. Output directory: `dist`
6. Set env var `VITE_API_URL` to your Render backend URL
   (and update `const API` in `App.jsx` to use `import.meta.env.VITE_API_URL`)

---

## API Reference

All endpoints accept `POST` with JSON body `{ "text": "..." }`.

```bash
# Test summarization
curl -X POST http://localhost:8000/summarize \
  -H "Content-Type: application/json" \
  -d '{"text": "Your long article text here..."}'

# Test sentiment
curl -X POST http://localhost:8000/sentiment \
  -H "Content-Type: application/json" \
  -d '{"text": "I love this project!"}'

# Test NER
curl -X POST http://localhost:8000/ner \
  -H "Content-Type: application/json" \
  -d '{"text": "Elon Musk founded SpaceX in California."}'
```
