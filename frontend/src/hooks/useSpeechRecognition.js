import { useEffect, useRef, useState, useCallback } from "react";

/**
 * useSpeechRecognition — lightweight wrapper around webkitSpeechRecognition.
 * Returns interim + final transcript and start/stop controls.
 */
export default function useSpeechRecognition() {
  const recRef = useRef(null);
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const finalRef = useRef("");
  const [finalText, setFinalText] = useState("");
  const [error, setError] = useState(null);
  const stopRequestedRef = useRef(false);

  useEffect(() => {
    const SR =
      typeof window !== "undefined"
        ? window.SpeechRecognition || window.webkitSpeechRecognition
        : null;
    if (!SR) {
      setSupported(false);
      return;
    }
    setSupported(true);
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onresult = (e) => {
      let interimStr = "";
      let finalAdd = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        if (res.isFinal) finalAdd += res[0].transcript + " ";
        else interimStr += res[0].transcript;
      }
      if (finalAdd) {
        finalRef.current = (finalRef.current + " " + finalAdd).trim();
        setFinalText(finalRef.current);
      }
      setInterim(interimStr);
    };
    rec.onerror = (e) => {
      setError(e.error || "speech_error");
    };
    rec.onend = () => {
      setListening(false);
      // Auto-restart unless stop was explicitly requested
      if (!stopRequestedRef.current) {
        try {
          rec.start();
          setListening(true);
        } catch (_) {}
      }
    };
    recRef.current = rec;
    return () => {
      stopRequestedRef.current = true;
      try { rec.stop(); } catch (_) {}
    };
  }, []);

  const start = useCallback(() => {
    if (!recRef.current) return;
    stopRequestedRef.current = false;
    finalRef.current = "";
    setFinalText("");
    setInterim("");
    setError(null);
    try {
      recRef.current.start();
      setListening(true);
    } catch (_) {
      // already started
    }
  }, []);

  const stop = useCallback(() => {
    if (!recRef.current) return "";
    stopRequestedRef.current = true;
    try { recRef.current.stop(); } catch (_) {}
    setListening(false);
    const out = (finalRef.current + " " + interim).trim();
    return out;
  }, [interim]);

  return { supported, listening, interim, finalText, error, start, stop };
}
