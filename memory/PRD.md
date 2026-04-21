# Cadence — AI Voice Interviewer — PRD

## Original Problem Statement
Build a production-ready, premium-feeling AI voice interviewer that screens tutor candidates (Cuemath-level hiring), conducts natural voice conversations, evaluates 5 soft-skill dimensions (Clarity, Warmth, Patience, Simplicity, English Fluency) and delivers an explainable scorecard with verbatim evidence quotes + a final recommendation (Strong Yes / Yes / Borderline / No).

## Architecture
- **Frontend**: React 19 + Tailwind + Framer Motion + Recharts. Browser Web Speech API for STT.
- **Backend**: FastAPI + Motor (async MongoDB).
- **AI**: GPT-5.2 (via `emergentintegrations.LlmChat`) for adaptive interviewing + evaluation. OpenAI TTS (`tts-1` / voice `coral`) via `emergentintegrations.OpenAITextToSpeech` for natural voice. All auth-free.
- **Collections**: `sessions`, `reports` (indexed by `session_id`).

## User Personas
- **Candidate** — tutor applicant, public URL, no login, 10-min voice conversation.
- **Hiring Admin** — reviews scorecards at `/admin`, opens per-candidate `/report/:id`.

## Core Static Requirements
- Natural voice interview (<1.5s perceived response, TTS audio streamed as base64 mp3).
- Adaptive 6-7 question arc; auto-terminates & scores.
- Structured report with per-dimension 1-5 scores + explanations + 3-5 verbatim quotes + overall + recommendation.
- Graceful handling of silence, one-word answers, long rants.

## Implemented (2026-02-21)
- ✅ Landing page (hero with abstract sound-wave background, bento feature grid, how-it-works CTA).
- ✅ Candidate setup page with role picker.
- ✅ Voice interview page — animated VoiceOrb (idle/listening/thinking/speaking), live streaming transcript, Web Speech API + typed-mode fallback, TTS playback.
- ✅ Report page with Recharts radar + horizontal bar, 5 score cards, evidence quotes, strengths/growth, full transcript replay.
- ✅ Admin dashboard — stats, search, filter (all/completed/live), candidates table, 8s polling.
- ✅ Backend endpoints: `POST /api/interview/start`, `POST /api/interview/respond`, `GET /api/interview/{id}`, `GET /api/report/{id}`, `POST /api/report/{id}/regenerate`, `GET /api/candidates`, `POST /api/tts`.
- ✅ Hardened LLM JSON extraction (fence stripping + control-char sanitizer + 3-attempt retry with re-prompt).
- ✅ Session kept `in_progress` if report gen fails so it can be regenerated.

## Backlog / Next
- **P0** — None blocking.
- **P1** — Interview replay with per-turn audio playback from stored base64 or object storage.
- **P1** — Admin bulk export (CSV) of candidate scorecards.
- **P1** — Multi-language support (Hindi / Spanish) — both STT language hint + LLM system prompt.
- **P2** — Emotion-aware responses (sentiment-colored follow-ups).
- **P2** — Candidate progress tracking across multiple sessions.
- **P2** — Interview replay with waveform scrubber.
- **P2** — SSO for admin (Emergent Google Auth).

## Testing
- `testing_agent_v3` iteration_1: backend 9/11 first-run → 11/11 after hardening, frontend 100%.
