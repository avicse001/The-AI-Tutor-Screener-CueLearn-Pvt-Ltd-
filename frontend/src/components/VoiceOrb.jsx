import React from "react";
import { motion } from "framer-motion";

/**
 * VoiceOrb — animated living orb that reflects interviewer state.
 * states: "idle" | "listening" | "thinking" | "speaking"
 */
export default function VoiceOrb({ state = "idle", size = 280 }) {
  const ringColors = {
    idle: "#1A3626",
    listening: "#C85A40",
    thinking: "#DDA74F",
    speaking: "#1A3626",
  };
  const color = ringColors[state] || ringColors.idle;

  const pulse = {
    idle: { scale: [1, 1.02, 1], opacity: 1 },
    listening: { scale: [1, 1.06, 1], opacity: 1 },
    thinking: { scale: [1, 1.01, 1], opacity: 1 },
    speaking: { scale: [1, 1.04, 1], opacity: 1 },
  };

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
      data-testid="voice-orb"
      data-state={state}
    >
      {/* Expanding rings when speaking */}
      {state === "speaking" &&
        [0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="absolute rounded-full border"
            style={{
              borderColor: color,
              width: size,
              height: size,
            }}
            initial={{ scale: 1, opacity: 0.5 }}
            animate={{ scale: 1.6, opacity: 0 }}
            transition={{
              duration: 2.2,
              delay: i * 0.6,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        ))}

      {/* Listening — gentle pulse rings in terracotta */}
      {state === "listening" &&
        [0, 1].map((i) => (
          <motion.span
            key={i}
            className="absolute rounded-full border-2"
            style={{ borderColor: color, width: size, height: size }}
            initial={{ scale: 1, opacity: 0.4 }}
            animate={{ scale: 1.25, opacity: 0 }}
            transition={{
              duration: 1.4,
              delay: i * 0.45,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        ))}

      {/* Core orb */}
      <motion.div
        className="relative rounded-full orb-glow overflow-hidden"
        style={{
          width: size * 0.72,
          height: size * 0.72,
          background:
            state === "thinking"
              ? "conic-gradient(from 0deg, #1A3626, #DDA74F, #C85A40, #1A3626)"
              : "radial-gradient(circle at 30% 30%, #F3EDDF 0%, #DDA74F 45%, #1A3626 100%)",
        }}
        animate={
          state === "thinking"
            ? { rotate: 360 }
            : pulse[state]
        }
        transition={
          state === "thinking"
            ? { duration: 3.5, repeat: Infinity, ease: "linear" }
            : { duration: 1.6, repeat: Infinity, ease: "easeInOut" }
        }
      >
        {/* Inner highlight */}
        <div
          className="absolute rounded-full"
          style={{
            inset: "12%",
            background:
              "radial-gradient(circle at 30% 25%, rgba(255,255,255,0.55), rgba(255,255,255,0) 55%)",
          }}
        />
      </motion.div>

      {/* State label */}
      <div className="absolute -bottom-10 left-0 right-0 text-center">
        <span
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/70 backdrop-blur border border-[#E5E2DC] text-xs font-mono uppercase tracking-[0.2em] text-[#1A3626]"
          data-testid="voice-orb-state-label"
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: color }}
          />
          {state}
        </span>
      </div>
    </div>
  );
}
