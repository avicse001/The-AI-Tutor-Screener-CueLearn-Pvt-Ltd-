import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Header from "@/components/Header";
import { getReport, getSession, regenerateReport } from "@/lib/api";
import { toast } from "sonner";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { motion } from "framer-motion";
import {
  Quote,
  Star,
  Sparkles,
  TrendingUp,
  Loader2,
  ArrowLeft,
  User,
} from "lucide-react";

const DIM_LABELS = {
  clarity: "Clarity",
  warmth: "Warmth",
  patience: "Patience",
  simplicity: "Simplicity",
  english_fluency: "English Fluency",
};

const REC_STYLES = {
  "Strong Yes": "bg-green-100 text-green-900 border-green-200",
  Yes: "bg-blue-100 text-blue-900 border-blue-200",
  Borderline: "bg-yellow-100 text-yellow-900 border-yellow-200",
  No: "bg-red-100 text-red-900 border-red-200",
};

export default function Report() {
  const { sessionId } = useParams();
  const [report, setReport] = useState(null);
  const [session, setSession] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let tries = 0;
    let stopped = false;
    const load = async () => {
      try {
        const r = await getReport(sessionId);
        const s = await getSession(sessionId).catch(() => null);
        if (!stopped) {
          setReport(r);
          setSession(s);
        }
      } catch (e) {
        tries += 1;
        if (tries < 8 && !stopped) setTimeout(load, 1200);
        else if (!stopped) setErr("Report not available yet.");
      }
    };
    load();
    return () => {
      stopped = true;
    };
  }, [sessionId]);

  if (err) {
    return (
      <div className="min-h-screen bg-[#F9F6F0]">
        <Header />
        <div className="max-w-3xl mx-auto px-6 py-20 text-center">
          <p className="text-[#5C5C5C]">{err}</p>
          <button
            data-testid="report-regenerate-btn"
            onClick={async () => {
              try {
                toast.info("Regenerating report…");
                await regenerateReport(sessionId);
                const r = await getReport(sessionId);
                setReport(r);
                setErr(null);
              } catch (e) {
                toast.error("Still failing — please retry in a moment.");
              }
            }}
            className="mt-4 inline-flex items-center gap-2 bg-[#1A3626] text-[#F9F6F0] rounded-full px-5 py-2.5"
          >
            Generate report
          </button>
          <div className="mt-4">
            <Link
              to="/admin"
              className="inline-block text-[#1A3626] underline text-sm"
              data-testid="report-back-admin"
            >
              Back to admin
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-[#F9F6F0] flex items-center justify-center">
        <Header />
        <div className="text-center">
          <Loader2 className="w-7 h-7 animate-spin mx-auto text-[#1A3626]" />
          <p className="mt-4 text-sm text-[#5C5C5C] font-mono uppercase tracking-[0.2em]">
            Scoring interview…
          </p>
        </div>
      </div>
    );
  }

  const radarData = Object.entries(report.scores || {}).map(([k, v]) => ({
    dim: DIM_LABELS[k] || k,
    score: v,
    full: 5,
  }));

  const barData = radarData.map((r) => ({ name: r.dim, score: r.score }));

  const recBadge =
    REC_STYLES[report.recommendation] || REC_STYLES.Borderline;

  return (
    <div className="min-h-screen bg-[#F9F6F0]">
      <Header />
      <div className="max-w-7xl mx-auto px-6 py-10">
        <Link
          to="/admin"
          data-testid="report-back-link"
          className="inline-flex items-center gap-2 text-sm text-[#5C5C5C] hover:text-[#1A3626] mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> All candidates
        </Link>

        {/* Header card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl border border-[#E5E2DC] p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
        >
          <div className="lg:col-span-7">
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#C85A40]">
              Evaluation report
            </span>
            <h1
              className="mt-3 text-3xl sm:text-4xl tracking-tight text-[#1A3626]"
              data-testid="report-candidate-name"
              style={{ fontFamily: "Outfit" }}
            >
              {report.candidate_name}
            </h1>
            <div className="mt-2 flex items-center gap-3 text-sm text-[#5C5C5C]">
              <User className="w-4 h-4" /> {report.role}
              <span className="w-px h-3 bg-[#E5E2DC]" />
              <span className="font-mono">
                {new Date(report.created_at).toLocaleString()}
              </span>
            </div>
            <p className="mt-5 text-[#1C1C1C] leading-relaxed max-w-2xl">
              {report.summary}
            </p>
          </div>
          <div className="lg:col-span-5 flex flex-col items-stretch gap-3">
            <div className="bg-[#F9F6F0] border border-[#E5E2DC] rounded-2xl p-5 flex items-center justify-between">
              <div>
                <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                  Overall score
                </div>
                <div
                  data-testid="report-overall-score"
                  className="mt-1 text-4xl text-[#1A3626]"
                  style={{ fontFamily: "Outfit" }}
                >
                  {Number(report.overall_score).toFixed(1)}
                  <span className="text-lg text-[#5C5C5C]"> / 5</span>
                </div>
              </div>
              <Star className="w-8 h-8 text-[#DDA74F]" />
            </div>
            <div
              data-testid="report-recommendation"
              className={`rounded-2xl border p-5 ${recBadge}`}
            >
              <div className="text-xs font-mono uppercase tracking-[0.2em]">
                Recommendation
              </div>
              <div className="mt-1 text-2xl" style={{ fontFamily: "Outfit" }}>
                {report.recommendation}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Charts */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-3xl border border-[#E5E2DC] p-6">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-4 h-4 text-[#C85A40]" />
              <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                Soft-skill radar
              </span>
            </div>
            <ResponsiveContainer width="100%" height={320}>
              <RadarChart data={radarData} outerRadius={110}>
                <PolarGrid stroke="#E5E2DC" />
                <PolarAngleAxis dataKey="dim" tick={{ fill: "#1A3626", fontSize: 12 }} />
                <PolarRadiusAxis domain={[0, 5]} tick={{ fill: "#5C5C5C", fontSize: 10 }} />
                <Radar
                  name="Candidate"
                  dataKey="score"
                  stroke="#1A3626"
                  fill="#1A3626"
                  fillOpacity={0.2}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="lg:col-span-6 bg-white rounded-3xl border border-[#E5E2DC] p-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-4 h-4 text-[#C85A40]" />
              <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                Per-dimension scores
              </span>
            </div>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={barData} layout="vertical" margin={{ left: 30 }}>
                <XAxis type="number" domain={[0, 5]} tick={{ fill: "#5C5C5C", fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: "#1A3626", fontSize: 12 }}
                  width={100}
                />
                <Tooltip cursor={{ fill: "#F9F6F0" }} />
                <Bar dataKey="score" fill="#C85A40" radius={[0, 8, 8, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Explanations */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {Object.keys(DIM_LABELS).map((k) => (
            <div
              key={k}
              data-testid={`score-card-${k}`}
              className="bg-white rounded-2xl border border-[#E5E2DC] p-5 hover:-translate-y-1 hover:shadow-md transition-all"
            >
              <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                {DIM_LABELS[k]}
              </div>
              <div
                className="mt-2 text-3xl text-[#1A3626]"
                style={{ fontFamily: "Outfit" }}
              >
                {report.scores?.[k] ?? "-"}
                <span className="text-sm text-[#5C5C5C]"> / 5</span>
              </div>
              <p className="mt-3 text-xs text-[#5C5C5C] leading-relaxed">
                {report.explanations?.[k]}
              </p>
            </div>
          ))}
        </div>

        {/* Quotes */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-3xl border border-[#E5E2DC] p-6">
            <div className="flex items-center gap-2 mb-5">
              <Quote className="w-4 h-4 text-[#C85A40]" />
              <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                Evidence quotes
              </span>
            </div>
            <div className="space-y-4">
              {(report.quotes || []).map((q, i) => (
                <div
                  key={i}
                  data-testid={`quote-${i}`}
                  className="border-l-4 border-[#DDA74F] pl-4 py-2"
                >
                  <p
                    className="text-[#1A3626] leading-relaxed"
                    style={{ fontFamily: "Outfit" }}
                  >
                    "{q.text}"
                  </p>
                  <div className="mt-1 text-[10px] font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                    Evidences · {DIM_LABELS[q.dimension] || q.dimension}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-3xl border border-[#E5E2DC] p-6">
              <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                Strengths
              </div>
              <ul className="mt-3 space-y-2 text-sm text-[#1C1C1C]">
                {(report.strengths || []).map((s, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-[#1A3626]">✓</span> {s}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-white rounded-3xl border border-[#E5E2DC] p-6">
              <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                Growth areas
              </div>
              <ul className="mt-3 space-y-2 text-sm text-[#1C1C1C]">
                {(report.growth_areas || []).map((s, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-[#C85A40]">→</span> {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Transcript replay */}
        {session && (
          <div className="mt-8 bg-white rounded-3xl border border-[#E5E2DC] p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                Full transcript
              </span>
              <span className="text-xs text-[#5C5C5C]">
                {session.turns?.length || 0} turns
              </span>
            </div>
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-2">
              {(session.turns || []).map((t, i) => (
                <div
                  key={i}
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
                    {t.role === "interviewer" ? "Cadence" : report.candidate_name}
                  </div>
                  {t.text}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
