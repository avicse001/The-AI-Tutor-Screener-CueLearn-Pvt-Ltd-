import React from "react";
import Header from "@/components/Header";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Mic,
  Brain,
  BarChart3,
  ShieldCheck,
  Sparkles,
  Clock,
  ArrowRight,
  Quote,
  Waves,
} from "lucide-react";

const HERO_IMG =
  "https://static.prod-images.emergentagent.com/jobs/fa11e7fa-7bdd-4208-941a-03b30505e197/images/592c7dbe358896f651bbc6b7f2f4621cb5c51f6e702e638beb7ee8c440d8b45f.png";
const TEACHER_1 =
  "https://images.pexels.com/photos/5905753/pexels-photo-5905753.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";
const TEACHER_2 =
  "https://images.pexels.com/photos/8423062/pexels-photo-8423062.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940";

const features = [
  {
    icon: Mic,
    title: "Voice-first, not form-first",
    desc: "Real conversations — not MCQs. Candidates speak, Cadence listens, adapts, and digs deeper.",
  },
  {
    icon: Brain,
    title: "Adaptive questioning",
    desc: "Asks a warm opener, then dynamically follows up on vague answers, redirects tangents, and handles silence gracefully.",
  },
  {
    icon: BarChart3,
    title: "Explainable scorecards",
    desc: "Every score on Clarity, Warmth, Patience, Simplicity & Fluency is anchored to verbatim candidate quotes.",
  },
  {
    icon: ShieldCheck,
    title: "Hire with evidence",
    desc: "A final recommendation — Strong Yes · Yes · Borderline · No — backed by a replayable transcript.",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#F9F6F0]">
      <Header />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-70 pointer-events-none"
          style={{
            backgroundImage: `url(${HERO_IMG})`,
            backgroundSize: "cover",
            backgroundPosition: "center right",
            maskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0.9), rgba(0,0,0,0.3))",
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0.9), rgba(0,0,0,0.3))",
          }}
        />
        <div className="relative max-w-7xl mx-auto px-6 pt-20 pb-28 grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/70 backdrop-blur border border-[#E5E2DC] mb-8"
              data-testid="hero-pill"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#C85A40]" />
              <span className="text-xs font-mono uppercase tracking-[0.22em] text-[#1A3626]">
                AI voice interviewer · built for EdTech hiring
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.05 }}
              className="text-4xl sm:text-5xl lg:text-6xl tracking-tight font-medium text-[#1A3626] leading-[1.05]"
            >
              Screen 100 tutors
              <br />
              <span className="text-[#C85A40]">as carefully</span> as you'd
              <br />
              screen one.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15 }}
              className="mt-6 max-w-xl text-lg leading-relaxed text-[#5C5C5C]"
            >
              Cadence is a warm, human-like AI interviewer that evaluates
              clarity, patience and teaching ability — then delivers an
              explainable scorecard anchored in the candidate's own words.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.25 }}
              className="mt-10 flex flex-wrap gap-4 items-center"
            >
              <Link
                to="/setup"
                data-testid="hero-cta-start"
                className="group inline-flex items-center gap-2 bg-[#1A3626] hover:bg-[#244934] text-[#F9F6F0] rounded-full px-7 py-3.5 transition-all hover:-translate-y-0.5 shadow-sm"
              >
                Start a live interview
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                to="/admin"
                data-testid="hero-cta-admin"
                className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 border border-[#1A3626]/30 text-[#1A3626] hover:bg-[#1A3626]/5 transition-all"
              >
                View sample reports
              </Link>
            </motion.div>

            <div className="mt-12 flex items-center gap-6 text-sm text-[#5C5C5C]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#1A3626]" /> &lt; 1.5s response
              </div>
              <div className="w-px h-4 bg-[#E5E2DC]" />
              <div className="flex items-center gap-2">
                <Waves className="w-4 h-4 text-[#C85A40]" /> Natural voice
              </div>
              <div className="w-px h-4 bg-[#E5E2DC]" />
              <div>6-7 adaptive questions</div>
            </div>
          </div>

          {/* HERO right card — quote-driven */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="lg:col-span-5"
          >
            <div className="bg-white rounded-3xl border border-[#E5E2DC] p-7 shadow-sm relative overflow-hidden">
              <Quote className="w-8 h-8 text-[#DDA74F] mb-4" />
              <p
                className="text-xl leading-snug text-[#1A3626]"
                style={{ fontFamily: "Outfit" }}
              >
                "Fractions are like sharing a pizza — if we cut it into 4 equal
                slices and you eat one, you've eaten one out of four. That's
                one-fourth."
              </p>
              <div className="mt-6 flex items-center gap-3">
                <img
                  src={TEACHER_1}
                  alt="Candidate"
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <div className="text-sm text-[#1C1C1C]">Priya, Math Tutor candidate</div>
                  <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                    Simplicity · 5/5
                  </div>
                </div>
              </div>
              <div className="mt-6 pt-5 border-t border-[#E5E2DC] flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                  Recommendation
                </span>
                <span className="text-sm font-medium px-3 py-1 rounded-full bg-green-100 text-green-900">
                  Strong Yes · 4.6
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FEATURES — bento */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-5">
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#C85A40]">
              Why Cadence
            </span>
            <h2
              className="mt-3 text-3xl sm:text-4xl tracking-tight text-[#1A3626]"
              style={{ fontFamily: "Outfit" }}
            >
              Four capabilities that make hiring feel fair again.
            </h2>
            <p className="mt-5 text-[#5C5C5C] leading-relaxed">
              Built by senior AI engineers. Designed to make the best tutors
              obvious — and to give every candidate a respectful, human-feeling
              conversation.
            </p>
          </div>
          <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.5 }}
                className="group bg-white border border-[#E5E2DC] rounded-2xl p-6 hover:-translate-y-1 hover:shadow-md transition-all"
                data-testid={`feature-card-${i}`}
              >
                <div className="w-10 h-10 rounded-xl bg-[#1A3626]/5 flex items-center justify-center mb-4 group-hover:bg-[#1A3626] transition-colors">
                  <f.icon className="w-5 h-5 text-[#1A3626] group-hover:text-[#DDA74F] transition-colors" />
                </div>
                <h3
                  className="text-lg text-[#1A3626]"
                  style={{ fontFamily: "Outfit" }}
                >
                  {f.title}
                </h3>
                <p className="mt-2 text-sm text-[#5C5C5C] leading-relaxed">
                  {f.desc}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-6 pb-24">
        <div className="bg-[#1A3626] rounded-3xl p-10 lg:p-16 relative overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 text-[#F9F6F0]">
              <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#DDA74F]">
                How it works
              </span>
              <h2
                className="mt-3 text-3xl sm:text-4xl tracking-tight"
                style={{ fontFamily: "Outfit" }}
              >
                A 10-minute conversation. A lifetime's worth of signal.
              </h2>
              <ol className="mt-8 space-y-5">
                {[
                  ["01", "Candidate starts", "Name, role, click start. No logins, no friction."],
                  ["02", "Cadence interviews", "Natural voice conversation with adaptive follow-ups."],
                  ["03", "Report delivered", "Scorecard + quotes + recommendation, instantly."],
                ].map(([n, t, d]) => (
                  <li key={n} className="flex gap-5">
                    <span className="font-mono text-[#DDA74F] text-sm w-10 shrink-0 pt-1">
                      {n}
                    </span>
                    <div>
                      <div className="text-lg" style={{ fontFamily: "Outfit" }}>
                        {t}
                      </div>
                      <div className="text-sm text-[#F9F6F0]/70 mt-1">{d}</div>
                    </div>
                  </li>
                ))}
              </ol>
              <Link
                to="/setup"
                data-testid="how-cta-start"
                className="mt-10 inline-flex items-center gap-2 bg-[#DDA74F] hover:bg-[#C89238] text-[#1A3626] rounded-full px-6 py-3 transition-all hover:-translate-y-0.5"
              >
                Interview a candidate now <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="lg:col-span-5 relative">
              <img
                src={TEACHER_2}
                alt="Teacher"
                className="rounded-2xl w-full object-cover aspect-[4/5]"
              />
              <div className="absolute -bottom-5 -left-5 bg-white rounded-2xl border border-[#E5E2DC] p-4 shadow-md max-w-[240px]">
                <div className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                  Live transcript
                </div>
                <p className="mt-1 text-sm text-[#1A3626] leading-snug">
                  "I'd draw 4 circles on a notebook and ask them to shade one…"
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#E5E2DC]">
        <div className="max-w-7xl mx-auto px-6 py-10 flex flex-wrap items-center justify-between gap-4 text-sm text-[#5C5C5C]">
          <div>© {new Date().getFullYear()} Cadence — Built for premium EdTech hiring.</div>
          <div className="font-mono uppercase tracking-[0.2em] text-xs">
            hello@cadence.ai
          </div>
        </div>
      </footer>
    </div>
  );
}
