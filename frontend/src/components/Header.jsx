import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Waves } from "lucide-react";

export default function Header() {
  const loc = useLocation();
  const isActive = (p) => loc.pathname === p;
  const link = (to, label, testid) => (
    <Link
      to={to}
      data-testid={testid}
      className={`px-3 py-1.5 rounded-full text-sm transition-all ${
        isActive(to)
          ? "bg-[#1A3626] text-[#F9F6F0]"
          : "text-[#1C1C1C] hover:bg-[#E5E2DC]/60"
      }`}
    >
      {label}
    </Link>
  );
  return (
    <header
      className="sticky top-0 z-40 backdrop-blur-xl bg-[#F9F6F0]/75 border-b border-[#E5E2DC]/60"
      data-testid="site-header"
    >
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
          <div className="w-8 h-8 rounded-xl bg-[#1A3626] flex items-center justify-center">
            <Waves className="w-4 h-4 text-[#DDA74F]" />
          </div>
          <span className="text-lg tracking-tight" style={{ fontFamily: "Outfit" }}>
            Cadence<span className="text-[#C85A40]">.</span>
          </span>
          <span className="ml-2 text-[10px] font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
            AI Interviewer
          </span>
        </Link>
        <nav className="flex items-center gap-1">
          {link("/", "Home", "nav-home")}
          {link("/setup", "Start Interview", "nav-setup")}
          {link("/admin", "Admin", "nav-admin")}
        </nav>
      </div>
    </header>
  );
}
