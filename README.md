# 🎤 Cadence — AI Voice Interviewer

> Premium, production-grade AI voice interviewer for screening tutor candidates (Cuemath-level hiring).
> Conducts a warm, human-like voice conversation, evaluates 5 soft-skill dimensions, and generates an explainable scorecard with verbatim evidence quotes.

![Tech](https://img.shields.io/badge/React-19-61dafb)
![Tech](https://img.shields.io/badge/FastAPI-0.110-009688)
![Tech](https://img.shields.io/badge/MongoDB-7.x-47A248)
![Tech](https://img.shields.io/badge/GPT--5.2-OpenAI-412991)

---

## ✨ Features

- 🗣️ **Voice-first** natural conversation (browser Web Speech API → GPT-5.2 → OpenAI TTS)
- 🧠 **Adaptive 6-7 question arc** with warm, human persona
- 📊 **Structured scorecard** — 1-5 scores on Clarity, Warmth, Patience, Simplicity, English Fluency
- 🔍 **Evidence quotes** — every score anchored to verbatim candidate words
- ✅ **Final recommendation** — Strong Yes / Yes / Borderline / No
- 🎨 **Premium UI** — Framer Motion animations, Recharts, earthy Organic palette
- 📋 **Admin dashboard** — candidates table, search, filter, deep-link to reports
- 🔄 **Robust** — 3-attempt LLM JSON retry, regenerate-report endpoint, typed-mode fallback

---

## 📂 Project Structure

```
cadence/
├── backend/
│   ├── server.py              # FastAPI app, all /api routes
│   ├── requirements.txt       # Python deps (emergentintegrations, motor, fastapi…)
│   └── .env                   # MONGO_URL, DB_NAME, EMERGENT_LLM_KEY, CORS_ORIGINS
├── frontend/
│   ├── src/
│   │   ├── App.js             # React Router
│   │   ├── index.css          # Tailwind + theme tokens
│   │   ├── lib/api.js         # axios + playBase64Audio helper
│   │   ├── hooks/
│   │   │   └── useSpeechRecognition.js
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   └── VoiceOrb.jsx   # Framer Motion states: idle/listening/thinking/speaking
│   │   └── pages/
│   │       ├── Landing.jsx
│   │       ├── Setup.jsx
│   │       ├── Interview.jsx
│   │       ├── Report.jsx
│   │       └── Admin.jsx
│   ├── package.json
│   ├── tailwind.config.js
│   └── .env                   # REACT_APP_BACKEND_URL
└── README.md
```

---

## 🛠 Prerequisites

| Tool | Version | Install |
|---|---|---|
| **Node.js** | ≥ 18.x | https://nodejs.org |
| **Yarn** | ≥ 1.22 | `npm install -g yarn` |
| **Python** | ≥ 3.10 | https://www.python.org |
| **MongoDB** | ≥ 6.x | https://www.mongodb.com/try/download/community (or use Docker) |
| **Emergent LLM Key** | — | Sign up at https://app.emergent.sh — a Universal Key covers GPT-5.2 + OpenAI TTS |

> ✅ Works on macOS, Linux, and Windows (WSL recommended on Windows).
> ✅ Use **Google Chrome** for best voice recognition support.

---

## 🚀 Quick Start

### 1. Clone the repo

```bash
git clone <your-repo-url> cadence
cd cadence
```

### 2. Start MongoDB

**Option A — Docker (fastest):**
```bash
docker run -d --name cadence-mongo -p 27017:27017 mongo:7
```

**Option B — Local install:**
```bash
# macOS
brew tap mongodb/brew && brew install mongodb-community
brew services start mongodb-community

# Ubuntu/Debian
sudo systemctl start mongod
```

Verify:
```bash
mongosh --eval "db.runCommand({ ping: 1 })"
```

---

### 3. Backend setup

```bash
cd backend

# Create virtualenv
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# Install deps
pip install -r requirements.txt

# The project relies on the emergentintegrations library. If pip can't find it, install from Emergent's index:
pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/
```

**Create `backend/.env`:**

```env
MONGO_URL="mongodb://localhost:27017"
DB_NAME="cadence"
CORS_ORIGINS="http://localhost:3000"
EMERGENT_LLM_KEY="sk-emergent-xxxxxxxxxxxxxxxx"
```

> 🔑 Grab your Universal Key from the Emergent dashboard (Profile → Universal Key).
> Balance can be topped up or auto-refilled from the same page.

**Run backend:**

```bash
uvicorn server:app --reload --host 0.0.0.0 --port 8001
```

✅ You should see `Uvicorn running on http://0.0.0.0:8001` and `GET http://localhost:8001/api/` returns `{"service":"Cadence AI Voice Interviewer","status":"ok"}`.

---

### 4. Frontend setup

Open a **new terminal**:

```bash
cd frontend
yarn install
```

**Create `frontend/.env`:**

```env
REACT_APP_BACKEND_URL=http://localhost:8001
WDS_SOCKET_PORT=3000
```

> ⚠️ **Always use `REACT_APP_BACKEND_URL`** inside the React code — never hardcode URLs. The frontend appends `/api` automatically (see `src/lib/api.js`).

**Run frontend:**

```bash
yarn start
```

Open http://localhost:3000 🎉

---

## 🧪 Smoke test (2 minutes)

```bash
# 1. Backend health
curl http://localhost:8001/api/

# 2. Start a session
curl -X POST http://localhost:8001/api/interview/start \
  -H "Content-Type: application/json" \
  -d '{"candidate_name":"Priya","role":"Math Tutor"}'

# 3. Open the UI, click "Start a live interview", grant mic, speak!
```

---

## 🔌 API Reference

All endpoints are prefixed with `/api`.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/` | Health check |
| `POST` | `/interview/start` | `{candidate_name, role}` → `{session_id, question, audio_b64, done:false}` |
| `POST` | `/interview/respond` | `{session_id, transcript}` → `{question, audio_b64, done, report_id, report_error}` |
| `GET` | `/interview/{session_id}` | Full session incl. turns |
| `GET` | `/report/{session_id}` | Structured evaluation report |
| `POST` | `/report/{session_id}/regenerate` | Retry report generation |
| `GET` | `/candidates` | Admin list of all sessions + scores |
| `POST` | `/tts` | `{text, voice?}` → `{audio_b64}` for replay |

**Report schema:**

```json
{
  "session_id": "uuid",
  "candidate_name": "Priya",
  "role": "Math Tutor",
  "scores": {"clarity": 4, "warmth": 5, "patience": 4, "simplicity": 5, "english_fluency": 4},
  "explanations": {"clarity": "…", "warmth": "…", "…": "…"},
  "quotes": [{"text": "Fractions are like sharing a pizza…", "dimension": "simplicity"}],
  "overall_score": 4.4,
  "recommendation": "Yes",
  "summary": "…",
  "strengths": ["…", "…"],
  "growth_areas": ["…"]
}
```

---

## 🎨 Design System

Theme is defined in `src/index.css` (`:root` CSS vars) and `tailwind.config.js`.

| Token | Value | Use |
|---|---|---|
| `--primary` | `#1A3626` (deep forest green) | Buttons, headings, active states |
| `--accent-terracotta` | `#C85A40` | Accents, orange highlights |
| `--accent-ochre` | `#DDA74F` | Voice orb, icons, quotes |
| `--bg` | `#F9F6F0` (warm cream) | Page background |
| `--surface` | `#FFFFFF` | Cards |

Fonts: **Outfit** (headings), **Manrope** (body), **JetBrains Mono** (overline/code).
Icons: **lucide-react**. Charts: **recharts**. Animations: **framer-motion**.

---

## 🗣 How the voice pipeline works

```
┌────────────┐   mic      ┌──────────────────┐
│  Browser   ├───────────▶│ Web Speech API   │ (client-side STT — free)
│  (React)   │            └────────┬─────────┘
│            │                     │ transcript
│            │   POST /interview/respond
│            ├─────────────────────▼─────────────────┐
│            │                                        │
│            │            ┌────────────────────┐     │
│            │            │ FastAPI backend    │     │
│            │            │  GPT-5.2           │◀────┤ adaptive question
│            │            │  OpenAI TTS tts-1  │◀────┤ audio_b64 (mp3)
│            │            └────────────────────┘     │
│            │                                        │
│            │      After 7 turns / model signals done:
│            │      GPT-5.2 generates structured JSON report
│            │                                        │
│            ◀────────────────────────────────────────┘
│   Plays mp3 from base64, updates transcript,
│   navigates to /report/:id when done
└────────────┘
```

---

## 🐛 Troubleshooting

| Symptom | Fix |
|---|---|
| `ImportError: emergentintegrations` | `pip install emergentintegrations --extra-index-url https://d33sy5i8bnduwe.cloudfront.net/simple/` |
| 500 on `/interview/start` | Check `EMERGENT_LLM_KEY` is set and balance is non-zero (Emergent dashboard → Universal Key) |
| Mic button does nothing | Use Chrome. Allow mic permission. On Safari, Web Speech API support is limited — use the **"type instead"** fallback. |
| `CORS error` in browser | Add your frontend origin to `CORS_ORIGINS` in `backend/.env` (e.g. `http://localhost:3000`) |
| Mongo `ECONNREFUSED` | Ensure `mongod` is running and `MONGO_URL` matches |
| Audio won't play | Modern browsers block autoplay until user interaction. First click "Start a live interview" — that unlocks audio for the rest of the session. |
| Report page keeps loading | GPT-5.2 + JSON extraction can take 5–10s. If it persists, click **Generate report** (auto-retry uses `/api/report/{id}/regenerate`). |

---

## 🧰 Development tips

- Both servers hot-reload on save.
- Run backend lint: `ruff check backend/`
- Run frontend lint: `yarn lint` (ESLint configured).
- All interactive elements have `data-testid` attributes for automated testing.
- To reset all data: `mongosh cadence --eval "db.sessions.drop(); db.reports.drop();"`

---

## 🚢 Production deployment

### Backend
- Run with a production ASGI server:
  ```bash
  gunicorn -k uvicorn.workers.UvicornWorker server:app --bind 0.0.0.0:8001 --workers 2
  ```
- Set `CORS_ORIGINS` to your real frontend domain.
- Use MongoDB Atlas or a managed cluster for `MONGO_URL`.

### Frontend
```bash
cd frontend
yarn build
# Serve the /build folder behind Nginx / Vercel / Netlify / S3+CloudFront
```

Point `REACT_APP_BACKEND_URL` at your public API domain (e.g. `https://api.cadence.yourdomain.com`).

### One-shot with Docker Compose (optional)

```yaml
# docker-compose.yml
version: "3.9"
services:
  mongo:
    image: mongo:7
    ports: ["27017:27017"]
    volumes: ["mongo_data:/data/db"]
  backend:
    build: ./backend
    env_file: ./backend/.env
    environment:
      MONGO_URL: mongodb://mongo:27017
    depends_on: [mongo]
    ports: ["8001:8001"]
  frontend:
    build: ./frontend
    environment:
      REACT_APP_BACKEND_URL: http://localhost:8001
    ports: ["3000:3000"]
volumes:
  mongo_data:
```

---

## 🛣 Roadmap

- [ ] Interview replay with waveform scrubber + per-turn audio
- [ ] Admin CSV export of scorecards
- [ ] Multi-language mode (Hindi / Spanish)
- [ ] Emotion-aware follow-ups (sentiment signals)
- [ ] Shareable "candidate snapshot" PDF link
- [ ] Emergent Google Auth for admin panel

---

## 📄 License

MIT © You — build something incredible.

---

## 🙌 Credits

- **LLM**: OpenAI GPT-5.2 via Emergent Universal Key
- **Voice**: OpenAI TTS (`tts-1`, voice `coral`)
- **STT**: Browser Web Speech API
- **UI**: shadcn/ui + Tailwind + Framer Motion + Recharts + lucide-react
- **Design**: Organic & Earthy archetype — forest green, terracotta, ochre.
