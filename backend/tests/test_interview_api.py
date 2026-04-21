"""Backend API tests for Cadence AI Voice Interviewer."""
import os
import time
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://tutoreval-ai.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ALLOWED_RECS = {"Strong Yes", "Yes", "Borderline", "No"}
REQUIRED_DIMS = {"clarity", "warmth", "patience", "simplicity", "english_fluency"}

CANDIDATE_ANSWERS = [
    "I'm doing great, thanks for asking! Excited to be here today.",
    "I've been tutoring for about four years, mostly middle-school math. I love seeing kids have those aha moments.",
    "I'd use pizza slices. If you cut a pizza into four equal pieces and take one, that's one-fourth. It's just a way to talk about parts of a whole.",
    "I'd slow down, take a breath with them, and try a different example. Sometimes I ask what they think went wrong — it builds confidence.",
    "Negative numbers are like steps backwards. If you're at zero and walk back three, you're at minus three. It's just direction.",
    "I'd stay calm, praise effort, and break the problem into tiny steps so they can win on the small pieces first.",
    "Nope, this was lovely. Thank you so much!",
    "Thanks, appreciate it.",
]


@pytest.fixture(scope="module")
def session_ids():
    return {}


class TestHealth:
    def test_root(self):
        r = requests.get(f"{API}/", timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert data.get("status") == "ok"


class TestInterviewFlow:
    def test_start_interview(self, session_ids):
        r = requests.post(
            f"{API}/interview/start",
            json={"candidate_name": "TEST_Aanya", "role": "Math Tutor"},
            timeout=90,
        )
        assert r.status_code == 200, r.text
        d = r.json()
        assert "session_id" in d and isinstance(d["session_id"], str)
        assert d.get("done") is False
        assert isinstance(d.get("question"), str) and len(d["question"]) > 0
        assert isinstance(d.get("audio_b64"), str) and len(d["audio_b64"]) > 100
        session_ids["sid"] = d["session_id"]

    def test_get_session_after_start(self, session_ids):
        sid = session_ids["sid"]
        r = requests.get(f"{API}/interview/{sid}", timeout=30)
        assert r.status_code == 200
        s = r.json()
        assert s["session_id"] == sid
        assert s["candidate_name"] == "TEST_Aanya"
        assert s["role"] == "Math Tutor"
        assert s["status"] == "in_progress"
        assert isinstance(s["turns"], list) and len(s["turns"]) >= 1
        assert s["turns"][0]["role"] == "interviewer"

    def test_respond_until_done(self, session_ids):
        sid = session_ids["sid"]
        done = False
        report_id = None
        last_resp = None
        for i, ans in enumerate(CANDIDATE_ANSWERS):
            r = requests.post(
                f"{API}/interview/respond",
                json={"session_id": sid, "transcript": ans},
                timeout=120,
            )
            assert r.status_code == 200, f"turn {i}: {r.text}"
            d = r.json()
            last_resp = d
            assert isinstance(d.get("question"), str) and len(d["question"]) > 0
            assert isinstance(d.get("audio_b64"), str) and len(d["audio_b64"]) > 100
            if d.get("done"):
                done = True
                report_id = d.get("report_id")
                break
            # small pause between LLM calls
            time.sleep(0.3)
        assert done, f"Interview did not complete within 8 turns. last={last_resp}"
        assert report_id == sid
        session_ids["report_id"] = report_id

    def test_session_completed_status(self, session_ids):
        sid = session_ids["sid"]
        r = requests.get(f"{API}/interview/{sid}", timeout=30)
        assert r.status_code == 200
        s = r.json()
        assert s["status"] == "completed"
        assert s.get("completed_at")

    def test_respond_after_completed_returns_400(self, session_ids):
        sid = session_ids["sid"]
        r = requests.post(
            f"{API}/interview/respond",
            json={"session_id": sid, "transcript": "extra"},
            timeout=30,
        )
        assert r.status_code == 400


class TestReport:
    def test_report_structure(self, session_ids):
        sid = session_ids["sid"]
        # report is generated in respond; give a brief buffer
        for _ in range(3):
            r = requests.get(f"{API}/report/{sid}", timeout=30)
            if r.status_code == 200:
                break
            time.sleep(2)
        assert r.status_code == 200, r.text
        rep = r.json()
        assert rep["session_id"] == sid
        assert set(rep["scores"].keys()) >= REQUIRED_DIMS
        for dim in REQUIRED_DIMS:
            assert isinstance(rep["scores"][dim], int)
            assert 1 <= rep["scores"][dim] <= 5
            assert isinstance(rep["explanations"][dim], str)
        assert isinstance(rep["quotes"], list) and len(rep["quotes"]) >= 1
        for q in rep["quotes"]:
            assert "text" in q and "dimension" in q
        assert isinstance(rep["overall_score"], float)
        assert rep["recommendation"] in ALLOWED_RECS
        assert isinstance(rep["summary"], str) and len(rep["summary"]) > 0
        assert isinstance(rep["strengths"], list) and len(rep["strengths"]) >= 1
        assert isinstance(rep["growth_areas"], list) and len(rep["growth_areas"]) >= 1


class TestCandidatesList:
    def test_list_candidates(self, session_ids):
        sid = session_ids["sid"]
        r = requests.get(f"{API}/candidates", timeout=30)
        assert r.status_code == 200
        arr = r.json()
        assert isinstance(arr, list)
        match = [c for c in arr if c["session_id"] == sid]
        assert match, "Newly created session not present in /api/candidates"
        c = match[0]
        assert c["candidate_name"] == "TEST_Aanya"
        assert c["role"] == "Math Tutor"
        assert c["status"] == "completed"
        assert isinstance(c["overall_score"], float)
        assert c["recommendation"] in ALLOWED_RECS


class TestTTS:
    def test_tts_returns_audio(self):
        r = requests.post(f"{API}/tts", json={"text": "Hello there."}, timeout=60)
        assert r.status_code == 200
        d = r.json()
        assert isinstance(d.get("audio_b64"), str)
        assert len(d["audio_b64"]) > 100


class TestNotFound:
    def test_get_missing_session(self):
        r = requests.get(f"{API}/interview/nonexistent-id-xyz", timeout=15)
        assert r.status_code == 404

    def test_get_missing_report(self):
        r = requests.get(f"{API}/report/nonexistent-id-xyz", timeout=15)
        assert r.status_code == 404
