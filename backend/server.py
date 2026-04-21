from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import json
import re
import uuid
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone

from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.llm.openai import OpenAITextToSpeech

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# MongoDB
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY")

app = FastAPI(title="Cadence — AI Voice Interviewer")
api_router = APIRouter(prefix="/api")

# ---------- Models ----------
class Turn(BaseModel):
    role: str  # "interviewer" | "candidate"
    text: str
    ts: str

class StartInterviewIn(BaseModel):
    candidate_name: str
    role: str = "Math Tutor"

class RespondIn(BaseModel):
    session_id: str
    transcript: str

class TTSIn(BaseModel):
    text: str
    voice: str = "coral"

class Session(BaseModel):
    session_id: str
    candidate_name: str
    role: str
    status: str  # "in_progress" | "completed"
    turns: List[Turn] = []
    created_at: str
    completed_at: Optional[str] = None
    total_questions: int = 0

class Report(BaseModel):
    session_id: str
    candidate_name: str
    role: str
    scores: Dict[str, int]
    explanations: Dict[str, str]
    quotes: List[Dict[str, str]]
    overall_score: float
    recommendation: str  # "Strong Yes" | "Yes" | "Borderline" | "No"
    summary: str
    strengths: List[str]
    growth_areas: List[str]
    created_at: str

# ---------- Helpers ----------
INTERVIEWER_SYSTEM_PROMPT = """You are Cadence — a warm, human-like AI voice interviewer for screening {role} candidates at a premium EdTech company (Cuemath-level hiring).

Your personality: friendly, patient, curious, encouraging — like a kind senior teacher chatting over coffee. NOT robotic. Never condescending.

Your goals in this voice conversation:
- Evaluate soft skills: Clarity, Warmth, Patience, Simplicity of explanation, English fluency, Teaching ability.
- Ask short, natural questions. ONE question at a time.
- Ask adaptive follow-ups when answers are vague, short, or interesting.
- Gently redirect long tangents.
- If a candidate gives a one-word answer, warmly ask them to elaborate.
- If silence or unclear input, reprompt kindly.

Interview arc (aim for 6-7 total questions, adapt):
1. Warm opener — "How are you doing today?" or similar, brief ice-breaker.
2. Background — why teaching, their experience.
3. Teaching scenario — "Imagine a 9-year-old is confused about fractions. How would you explain it?"
4. Empathy scenario — "A student keeps giving wrong answers and is getting frustrated. What do you do?"
5. Simplification — ask them to explain a concept (fractions, negative numbers, or something in their subject) like the student is 8.
6. Patience scenario — dealing with a repeated mistake or silent student.
7. Closing — anything they want to ask or add.

RULES for your output:
- Output STRICT JSON only, no prose outside JSON. Format:
  {{"question": "<what you will say next, conversational, 1-3 short sentences, voice-friendly>", "done": <true|false>, "reason": "<optional short reason if done>"}}
- Set done=true only after the closing exchange (~6-7 meaningful candidate answers received).
- Keep each utterance under 60 words. Voice-first — sound natural when spoken aloud.
- Refer to candidate by first name occasionally (candidate_name provided below): {candidate_name}
- No markdown, no emojis, no lists in the spoken question.
"""

REPORT_SYSTEM_PROMPT = """You are an expert EdTech hiring evaluator. You will receive the full transcript of a voice interview between an AI interviewer and a candidate applying for a {role} position.

Evaluate the candidate on EXACTLY these 5 soft-skill dimensions, each scored 1-5 integer:
- clarity: clarity of communication & thought organization
- warmth: warmth, friendliness, rapport-building
- patience: patience, composure, student-centered approach
- simplicity: ability to simplify concepts (teaching ability)
- english_fluency: English fluency & grammar

For each dimension provide a short (1-2 sentence) explanation grounded in the transcript.

Extract 3-5 verbatim candidate QUOTES from the transcript that best support your scoring. For each quote include which dimension it evidences.

Provide:
- overall_score: float average of the 5 scores, rounded to 1 decimal
- recommendation: one of "Strong Yes" (>=4.5), "Yes" (3.8-4.4), "Borderline" (3.0-3.7), "No" (<3.0). Use overall_score to anchor but you may use judgment.
- summary: 2-3 sentence executive summary.
- strengths: list of 2-4 short bullets.
- growth_areas: list of 2-3 short bullets.

OUTPUT STRICT JSON ONLY with this exact shape:
{{
  "scores": {{"clarity": int, "warmth": int, "patience": int, "simplicity": int, "english_fluency": int}},
  "explanations": {{"clarity": str, "warmth": str, "patience": str, "simplicity": str, "english_fluency": str}},
  "quotes": [{{"text": str, "dimension": str}}],
  "overall_score": float,
  "recommendation": str,
  "summary": str,
  "strengths": [str],
  "growth_areas": [str]
}}
No markdown. No prose outside JSON.
"""

def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def _sanitize_json_text(s: str) -> str:
    """Escape raw control chars inside JSON string literals so json.loads succeeds."""
    out = []
    in_str = False
    escape = False
    for ch in s:
        if escape:
            out.append(ch)
            escape = False
            continue
        if ch == "\\" and in_str:
            out.append(ch)
            escape = True
            continue
        if ch == '"':
            in_str = not in_str
            out.append(ch)
            continue
        if in_str and ch in ("\n", "\r", "\t"):
            out.append({"\n": "\\n", "\r": "\\r", "\t": "\\t"}[ch])
            continue
        out.append(ch)
    return "".join(out)

def _extract_json(text: str) -> Dict[str, Any]:
    """Best-effort JSON extractor (strips code fences, finds first {...} block, sanitizes control chars)."""
    if not text:
        raise ValueError("Empty LLM response")
    cleaned = text.strip()
    cleaned = re.sub(r"^```(?:json)?", "", cleaned, flags=re.IGNORECASE).strip()
    cleaned = re.sub(r"```$", "", cleaned).strip()
    candidates = [cleaned]
    match = re.search(r"\{.*\}", cleaned, re.DOTALL)
    if match:
        candidates.append(match.group(0))
    last_err = None
    for cand in candidates:
        for attempt in (cand, _sanitize_json_text(cand)):
            try:
                return json.loads(attempt)
            except Exception as e:
                last_err = e
    raise last_err or ValueError("JSON parse failed")

async def _llm_next_question(session: Dict[str, Any]) -> Dict[str, Any]:
    sys_prompt = INTERVIEWER_SYSTEM_PROMPT.format(
        role=session["role"], candidate_name=session["candidate_name"]
    )
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session["session_id"],
        system_message=sys_prompt,
    ).with_model("openai", "gpt-5.2")

    # Build a compact transcript recap as the user message
    turns = session.get("turns", [])
    if not turns:
        user_text = "Begin the interview now with a warm, short opener greeting the candidate by name."
    else:
        convo_lines = []
        for t in turns:
            who = "Interviewer" if t["role"] == "interviewer" else "Candidate"
            convo_lines.append(f"{who}: {t['text']}")
        convo = "\n".join(convo_lines)
        user_text = (
            f"Conversation so far:\n---\n{convo}\n---\n"
            f"Produce the next JSON response (next question OR done=true if natural closing reached)."
        )

    resp = await chat.send_message(UserMessage(text=user_text))
    try:
        return _extract_json(resp)
    except Exception as e:
        logging.warning(f"LLM JSON parse fail, raw: {resp[:300]} err={e}")
        return {"question": resp.strip()[:280] or "Could you tell me a bit more about that?", "done": False}

async def _llm_generate_report(session: Dict[str, Any]) -> Dict[str, Any]:
    sys_prompt = REPORT_SYSTEM_PROMPT.format(role=session["role"])

    transcript_lines = []
    for t in session.get("turns", []):
        who = "Interviewer" if t["role"] == "interviewer" else "Candidate"
        transcript_lines.append(f"{who}: {t['text']}")
    transcript = "\n".join(transcript_lines) or "(no transcript)"

    base_user = f"Candidate: {session['candidate_name']}\nRole: {session['role']}\n\nTRANSCRIPT:\n{transcript}\n\nReturn ONLY the JSON evaluation."

    last_err = None
    for attempt in range(3):
        try:
            chat = LlmChat(
                api_key=EMERGENT_LLM_KEY,
                session_id=f"report-{session['session_id']}-{attempt}",
                system_message=sys_prompt,
            ).with_model("openai", "gpt-5.2")
            user_text = base_user if attempt == 0 else (
                base_user
                + "\n\nIMPORTANT: previous attempt returned invalid JSON. "
                "Output ONLY a single valid JSON object. Escape all double quotes inside string values with \\\". "
                "No markdown, no code fences, no text before or after."
            )
            resp = await chat.send_message(UserMessage(text=user_text))
            return _extract_json(resp)
        except Exception as e:
            last_err = e
            logging.warning(f"Report gen attempt {attempt+1} failed: {e}")
    raise last_err or RuntimeError("Report generation failed")

async def _tts_b64(text: str, voice: str = "coral") -> str:
    if not text:
        return ""
    tts = OpenAITextToSpeech(api_key=EMERGENT_LLM_KEY)
    # tts-1 is fast, great for real-time conversation
    safe_text = text[:4000]
    return await tts.generate_speech_base64(
        text=safe_text, model="tts-1", voice=voice, speed=1.0
    )

# ---------- Routes ----------
@api_router.get("/")
async def root():
    return {"service": "Cadence AI Voice Interviewer", "status": "ok"}

@api_router.post("/interview/start")
async def start_interview(body: StartInterviewIn):
    session_id = str(uuid.uuid4())
    session = {
        "session_id": session_id,
        "candidate_name": body.candidate_name.strip() or "Candidate",
        "role": body.role.strip() or "Math Tutor",
        "status": "in_progress",
        "turns": [],
        "created_at": now_iso(),
        "completed_at": None,
        "total_questions": 0,
    }
    # First AI question
    ai = await _llm_next_question(session)
    question = ai.get("question", "Hi! Ready to begin?")
    session["turns"].append({"role": "interviewer", "text": question, "ts": now_iso()})
    session["total_questions"] = 1

    await db.sessions.insert_one({**session})

    audio_b64 = await _tts_b64(question)
    return {
        "session_id": session_id,
        "question": question,
        "audio_b64": audio_b64,
        "done": False,
    }

@api_router.post("/interview/respond")
async def respond_interview(body: RespondIn):
    session = await db.sessions.find_one({"session_id": body.session_id}, {"_id": 0})
    if not session:
        raise HTTPException(404, "Session not found")
    if session["status"] != "in_progress":
        raise HTTPException(400, "Session already completed")

    transcript = body.transcript.strip()
    if not transcript:
        transcript = "(silence — no clear response)"

    session["turns"].append({"role": "candidate", "text": transcript, "ts": now_iso()})

    # Decide: end after 7 interviewer questions max
    forced_done = session["total_questions"] >= 7
    ai = {"done": True, "question": "Thank you so much for your time today. We'll be in touch soon!"} if forced_done else await _llm_next_question(session)

    done = bool(ai.get("done", False)) or forced_done
    question = ai.get("question") or "Thanks for sharing. Could you tell me more about that?"

    session["turns"].append({"role": "interviewer", "text": question, "ts": now_iso()})
    if not done:
        session["total_questions"] += 1

    update: Dict[str, Any] = {
        "turns": session["turns"],
        "total_questions": session["total_questions"],
    }

    audio_b64 = await _tts_b64(question)
    report_id = None
    report_error = None
    if done:
        try:
            rep = await _llm_generate_report(session)
            report_doc = {
                "session_id": body.session_id,
                "candidate_name": session["candidate_name"],
                "role": session["role"],
                "scores": rep.get("scores", {}),
                "explanations": rep.get("explanations", {}),
                "quotes": rep.get("quotes", []),
                "overall_score": float(rep.get("overall_score", 0.0)),
                "recommendation": rep.get("recommendation", "Borderline"),
                "summary": rep.get("summary", ""),
                "strengths": rep.get("strengths", []),
                "growth_areas": rep.get("growth_areas", []),
                "created_at": now_iso(),
            }
            await db.reports.update_one(
                {"session_id": body.session_id},
                {"$set": report_doc},
                upsert=True,
            )
            report_id = body.session_id
            session["status"] = "completed"
            session["completed_at"] = now_iso()
            update["status"] = "completed"
            update["completed_at"] = session["completed_at"]
        except Exception as e:
            logging.exception(f"Report gen failed: {e}")
            report_error = "report_generation_failed"
            # Keep session in_progress so a retry endpoint can be called
            done = False

    await db.sessions.update_one({"session_id": body.session_id}, {"$set": update})

    return {
        "question": question,
        "audio_b64": audio_b64,
        "done": done,
        "report_id": report_id,
        "report_error": report_error,
    }

@api_router.get("/interview/{session_id}")
async def get_session(session_id: str):
    s = await db.sessions.find_one({"session_id": session_id}, {"_id": 0})
    if not s:
        raise HTTPException(404, "Not found")
    return s

@api_router.get("/report/{session_id}")
async def get_report(session_id: str):
    r = await db.reports.find_one({"session_id": session_id}, {"_id": 0})
    if not r:
        raise HTTPException(404, "Report not ready")
    return r

@api_router.get("/candidates")
async def list_candidates():
    sessions = await db.sessions.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    ids = [s["session_id"] for s in sessions]
    reports = {}
    async for r in db.reports.find({"session_id": {"$in": ids}}, {"_id": 0}):
        reports[r["session_id"]] = r

    out = []
    for s in sessions:
        rep = reports.get(s["session_id"])
        out.append({
            "session_id": s["session_id"],
            "candidate_name": s["candidate_name"],
            "role": s["role"],
            "status": s["status"],
            "created_at": s["created_at"],
            "overall_score": rep["overall_score"] if rep else None,
            "recommendation": rep["recommendation"] if rep else None,
        })
    return out

@api_router.post("/report/{session_id}/regenerate")
async def regenerate_report(session_id: str):
    session = await db.sessions.find_one({"session_id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(404, "Session not found")
    try:
        rep = await _llm_generate_report(session)
    except Exception as e:
        logging.exception(f"Regenerate report failed: {e}")
        raise HTTPException(500, "Report generation failed")
    report_doc = {
        "session_id": session_id,
        "candidate_name": session["candidate_name"],
        "role": session["role"],
        "scores": rep.get("scores", {}),
        "explanations": rep.get("explanations", {}),
        "quotes": rep.get("quotes", []),
        "overall_score": float(rep.get("overall_score", 0.0)),
        "recommendation": rep.get("recommendation", "Borderline"),
        "summary": rep.get("summary", ""),
        "strengths": rep.get("strengths", []),
        "growth_areas": rep.get("growth_areas", []),
        "created_at": now_iso(),
    }
    await db.reports.update_one({"session_id": session_id}, {"$set": report_doc}, upsert=True)
    await db.sessions.update_one(
        {"session_id": session_id},
        {"$set": {"status": "completed", "completed_at": now_iso()}},
    )
    return {"report_id": session_id, "ok": True}

@api_router.post("/tts")
async def tts_endpoint(body: TTSIn):
    audio_b64 = await _tts_b64(body.text, voice=body.voice)
    return {"audio_b64": audio_b64}

# Mount
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
