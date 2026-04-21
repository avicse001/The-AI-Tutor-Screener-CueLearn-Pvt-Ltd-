import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API, timeout: 60000 });

export const startInterview = (candidate_name, role) =>
  api.post("/interview/start", { candidate_name, role }).then((r) => r.data);

export const respondInterview = (session_id, transcript) =>
  api.post("/interview/respond", { session_id, transcript }).then((r) => r.data);

export const getReport = (session_id) =>
  api.get(`/report/${session_id}`).then((r) => r.data);

export const getSession = (session_id) =>
  api.get(`/interview/${session_id}`).then((r) => r.data);

export const listCandidates = () =>
  api.get(`/candidates`).then((r) => r.data);

export const regenerateReport = (session_id) =>
  api.post(`/report/${session_id}/regenerate`).then((r) => r.data);

export const playBase64Audio = (b64) =>
  new Promise((resolve) => {
    if (!b64) return resolve();
    const audio = new Audio(`data:audio/mp3;base64,${b64}`);
    audio.onended = () => resolve();
    audio.onerror = () => resolve();
    audio.play().catch(() => resolve());
  });
