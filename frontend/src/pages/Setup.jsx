import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { motion } from "framer-motion";
import { ArrowRight, User, Briefcase, Loader2 } from "lucide-react";
import { startInterview } from "@/lib/api";
import { toast } from "sonner";

const ROLES = [
  "Math Tutor",
  "English Tutor",
  "Science Tutor",
  "Coding Mentor",
  "Early Years Teacher",
];

export default function Setup() {
  const [name, setName] = useState("");
  const [role, setRole] = useState(ROLES[0]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onStart = async () => {
    if (!name.trim()) {
      toast.error("Please enter your name");
      return;
    }
    setLoading(true);
    try {
      const data = await startInterview(name.trim(), role);
      sessionStorage.setItem(
        `cadence-first-${data.session_id}`,
        JSON.stringify({ question: data.question, audio_b64: data.audio_b64 })
      );
      navigate(`/interview/${data.session_id}`);
    } catch (e) {
      toast.error("Could not start interview. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9F6F0]">
      <Header />
      <div className="max-w-3xl mx-auto px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#C85A40]">
            Candidate setup
          </span>
          <h1
            className="mt-3 text-3xl sm:text-4xl tracking-tight text-[#1A3626]"
            style={{ fontFamily: "Outfit" }}
          >
            Before we begin — tell Cadence a little about yourself.
          </h1>
          <p className="mt-4 text-[#5C5C5C]">
            This interview is a ~10-minute voice conversation. Find a quiet
            spot and allow microphone access when prompted.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-10 bg-white rounded-3xl border border-[#E5E2DC] p-8 shadow-sm space-y-6"
        >
          <div>
            <label className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
              Your name
            </label>
            <div className="mt-2 flex items-center gap-3 border border-[#E5E2DC] rounded-2xl px-4 py-3 focus-within:border-[#1A3626] transition-colors">
              <User className="w-4 h-4 text-[#5C5C5C]" />
              <input
                data-testid="setup-name-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="bg-transparent outline-none flex-1 text-[#1C1C1C]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
              Role you're interviewing for
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {ROLES.map((r) => (
                <button
                  key={r}
                  data-testid={`setup-role-${r.replace(/\s+/g, "-").toLowerCase()}`}
                  onClick={() => setRole(r)}
                  className={`px-4 py-2 rounded-full text-sm border transition-all ${
                    role === r
                      ? "bg-[#1A3626] text-[#F9F6F0] border-[#1A3626]"
                      : "bg-transparent border-[#E5E2DC] text-[#1C1C1C] hover:border-[#1A3626]/50"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5" />
                    {r}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E5E2DC] flex items-center justify-between">
            <span className="text-xs text-[#5C5C5C]">
              You'll be able to see live transcripts during the interview.
            </span>
            <button
              data-testid="setup-start-btn"
              onClick={onStart}
              disabled={loading}
              className="inline-flex items-center gap-2 bg-[#1A3626] hover:bg-[#244934] disabled:opacity-60 text-[#F9F6F0] rounded-full px-6 py-3 transition-all hover:-translate-y-0.5"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Warming up Cadence…
                </>
              ) : (
                <>
                  Start interview <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </motion.div>

        <div className="mt-8 text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C] text-center">
          Tip · use Chrome for best voice recognition
        </div>
      </div>
    </div>
  );
}
