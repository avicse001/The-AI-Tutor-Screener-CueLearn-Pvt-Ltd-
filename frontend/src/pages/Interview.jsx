import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import VoiceOrb from "@/components/VoiceOrb";
import useSpeechRecognition from "@/hooks/useSpeechRecognition";
import { respondInterview, playBase64Audio } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";
import { Mic, MicOff, Loader2, FileText, AlertTriangle, Type } from "lucide-react";
import { toast } from "sonner";

export default function Interview() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState("idle"); // idle | speaking | listening | thinking
  const [turns, setTurns] = useState([]); // {role, text}
  const [currentQ, setCurrentQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [typedMode, setTypedMode] = useState(false);
  const [typed, setTyped] = useState("");
  const playedOnceRef = useRef(false);
  const transcriptEndRef = useRef(null);

  const sr = useSpeechRecognition();

  // Play first question on mount
  useEffect(() => {
    const raw = sessionStorage.getItem(`cadence-first-${sessionId}`);
    if (!raw || playedOnceRef.current) return;
    playedOnceRef.current = true;
    const { question, audio_b64 } = JSON.parse(raw);
    setCurrentQ(question);
    setTurns([{ role: "interviewer", text: question }]);
    (async () => {
      setState("speaking");
      await playBase64Audio(audio_b64);
      setState("idle");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, sr.interim]);

  const handleStartListening = () => {
    if (!sr.supported) {
      toast.info("Voice not supported in this browser. Switched to typing.");
      setTypedMode(true);
      return;
    }
    sr.start();
    setState("listening");
  };

  const handleStopAndSend = async () => {
    const userText = sr.stop();
    if (!userText) {
      toast.warning("I didn't catch that — please try again.");
      setState("idle");
      return;
    }
    await submitUser(userText);
  };

  const handleSubmitTyped = async () => {
    if (!typed.trim()) return;
    const t = typed.trim();
    setTyped("");
    await submitUser(t);
  };

  const submitUser = async (userText) => {
    setBusy(true);
    setState("thinking");
    setTurns((prev) => [...prev, { role: "candidate", text: userText }]);
    try {
      const data = await respondInterview(sessionId, userText);
      setTurns((prev) => [...prev, { role: "interviewer", text: data.question }]);
      setCurrentQ(data.question);
      setState("speaking");
      await playBase64Audio(data.audio_b64);
      setState("idle");
      if (data.done && data.report_id) {
        setTimeout(() => navigate(`/report/${sessionId}`), 900);
      } else if (data.report_error) {
        toast.error("Report couldn't be generated — please try again.");
      }
    } catch (e) {
      toast.error("Network hiccup — retrying in a moment.");
      setState("idle");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F6F0]">
      <Header />

      <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT — orb + controls */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full bg-white rounded-3xl border border-[#E5E2DC] p-10 flex flex-col items-center relative overflow-hidden">
            <div className="absolute top-4 left-4 flex items-center gap-2">
              <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                Session
              </span>
              <span
                data-testid="session-id-badge"
                className="text-xs font-mono text-[#1A3626]"
              >
                {sessionId.slice(0, 8)}…
              </span>
            </div>

            <VoiceOrb state={state} size={280} />

            <div className="mt-20 min-h-[80px] text-center max-w-xl">
              <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#C85A40]">
                Interviewer
              </span>
              <AnimatePresence mode="wait">
                <motion.p
                  key={currentQ}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4 }}
                  className="mt-2 text-lg text-[#1A3626] leading-snug"
                  style={{ fontFamily: "Outfit" }}
                  data-testid="current-question"
                >
                  {currentQ || "Starting interview…"}
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Controls */}
            <div className="mt-10 w-full flex flex-col items-center gap-3">
              {!typedMode ? (
                <>
                  {!sr.listening ? (
                    <button
                      data-testid="mic-start-btn"
                      onClick={handleStartListening}
                      disabled={busy || state === "speaking"}
                      className="group inline-flex items-center gap-3 bg-[#1A3626] hover:bg-[#244934] disabled:opacity-50 text-[#F9F6F0] rounded-full px-7 py-4 transition-all hover:-translate-y-0.5 shadow-sm"
                    >
                      <Mic className="w-5 h-5" />
                      {busy ? "Thinking…" : state === "speaking" ? "Listening to AI…" : "Tap to answer"}
                    </button>
                  ) : (
                    <button
                      data-testid="mic-stop-btn"
                      onClick={handleStopAndSend}
                      className="group inline-flex items-center gap-3 bg-[#C85A40] hover:bg-[#A9492F] text-white rounded-full px-7 py-4 transition-all hover:-translate-y-0.5 shadow-sm"
                    >
                      <MicOff className="w-5 h-5" />
                      Stop & send response
                    </button>
                  )}

                  <button
                    data-testid="toggle-typed-mode"
                    onClick={() => { sr.stop(); setTypedMode(true); setState("idle"); }}
                    className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C] hover:text-[#1A3626]"
                  >
                    <Type className="w-3.5 h-3.5 inline mr-1" /> type instead
                  </button>

                  {sr.interim && (
                    <div className="mt-2 text-sm italic text-[#5C5C5C] max-w-xl text-center">
                      "{sr.interim}"
                    </div>
                  )}

                  {!sr.supported && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-[#C85A40]">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Voice input not available — tap "type instead".
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full max-w-xl">
                  <textarea
                    data-testid="typed-response-input"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    rows={3}
                    placeholder="Type your answer…"
                    className="w-full border border-[#E5E2DC] rounded-2xl px-4 py-3 outline-none focus:border-[#1A3626] resize-none"
                  />
                  <div className="mt-3 flex items-center justify-between">
                    <button
                      data-testid="toggle-voice-mode"
                      onClick={() => setTypedMode(false)}
                      className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C] hover:text-[#1A3626]"
                    >
                      <Mic className="w-3.5 h-3.5 inline mr-1" /> use voice
                    </button>
                    <button
                      data-testid="typed-send-btn"
                      onClick={handleSubmitTyped}
                      disabled={busy || !typed.trim()}
                      className="inline-flex items-center gap-2 bg-[#1A3626] hover:bg-[#244934] disabled:opacity-50 text-[#F9F6F0] rounded-full px-5 py-2.5"
                    >
                      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                      Send answer
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT — live transcript */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-3xl border border-[#E5E2DC] p-6 h-[620px] flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-[#1A3626]" />
                <span className="text-sm" style={{ fontFamily: "Outfit" }}>
                  Live transcript
                </span>
              </div>
              <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                {turns.filter((t) => t.role === "candidate").length} answers
              </span>
            </div>
            <div
              className="flex-1 overflow-y-auto space-y-4 pr-2"
              data-testid="transcript-list"
            >
              {turns.map((t, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`rounded-2xl p-4 text-sm leading-relaxed ${
                    t.role === "interviewer"
                      ? "bg-[#F9F6F0] border border-[#E5E2DC]"
                      : "bg-[#1A3626] text-[#F9F6F0]"
                  }`}
                >
                  <div
                    className={`text-[10px] font-mono uppercase tracking-[0.2em] mb-1 ${
                      t.role === "interviewer" ? "text-[#C85A40]" : "text-[#DDA74F]"
                    }`}
                  >
                    {t.role === "interviewer" ? "Cadence" : "You"}
                  </div>
                  {t.text}
                </motion.div>
              ))}
              {sr.interim && (
                <div className="rounded-2xl p-4 text-sm italic bg-[#1A3626]/10 text-[#1A3626]">
                  <div className="text-[10px] font-mono uppercase tracking-[0.2em] mb-1 text-[#C85A40]">
                    You · speaking
                  </div>
                  {sr.interim}
                </div>
              )}
              <div ref={transcriptEndRef} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
