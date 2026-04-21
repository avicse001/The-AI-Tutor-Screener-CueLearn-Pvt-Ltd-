import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/Header";
import { listCandidates } from "@/lib/api";
import { motion } from "framer-motion";
import { Search, Users, ArrowUpRight, CircleDashed, CheckCircle2 } from "lucide-react";

const REC_STYLES = {
  "Strong Yes": "bg-green-100 text-green-900",
  Yes: "bg-blue-100 text-blue-900",
  Borderline: "bg-yellow-100 text-yellow-900",
  No: "bg-red-100 text-red-900",
};

export default function Admin() {
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let stopped = false;
    const load = async () => {
      try {
        const data = await listCandidates();
        if (!stopped) setRows(data || []);
      } catch (_) {}
      finally {
        if (!stopped) setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 8000);
    return () => { stopped = true; clearInterval(interval); };
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const matchesQ =
        !q ||
        r.candidate_name?.toLowerCase().includes(q.toLowerCase()) ||
        r.role?.toLowerCase().includes(q.toLowerCase());
      const matchesF =
        filter === "all" ||
        (filter === "completed" && r.status === "completed") ||
        (filter === "in_progress" && r.status === "in_progress");
      return matchesQ && matchesF;
    });
  }, [rows, q, filter]);

  const stats = useMemo(() => {
    const total = rows.length;
    const completed = rows.filter((r) => r.status === "completed").length;
    const strongYes = rows.filter((r) => r.recommendation === "Strong Yes").length;
    const avg =
      rows.filter((r) => r.overall_score != null).reduce((a, r) => a + r.overall_score, 0) /
      Math.max(1, rows.filter((r) => r.overall_score != null).length);
    return { total, completed, strongYes, avg };
  }, [rows]);

  return (
    <div className="min-h-screen bg-[#F9F6F0]">
      <Header />
      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#C85A40]">
              Admin dashboard
            </span>
            <h1
              className="mt-2 text-3xl sm:text-4xl tracking-tight text-[#1A3626]"
              style={{ fontFamily: "Outfit" }}
            >
              All candidates
            </h1>
          </div>
          <Link
            to="/setup"
            data-testid="admin-new-interview"
            className="inline-flex items-center gap-2 bg-[#1A3626] hover:bg-[#244934] text-[#F9F6F0] rounded-full px-5 py-2.5 text-sm"
          >
            + New interview
          </Link>
        </div>

        {/* Stats */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            ["Total", stats.total, Users],
            ["Completed", stats.completed, CheckCircle2],
            ["Strong Yes", stats.strongYes, ArrowUpRight],
            ["Avg score", stats.avg ? stats.avg.toFixed(1) : "—", CircleDashed],
          ].map(([label, value, Icon]) => (
            <div
              key={label}
              className="bg-white rounded-2xl border border-[#E5E2DC] p-5"
              data-testid={`stat-${label.toLowerCase().replace(" ", "-")}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                  {label}
                </span>
                <Icon className="w-4 h-4 text-[#C85A40]" />
              </div>
              <div
                className="mt-2 text-3xl text-[#1A3626]"
                style={{ fontFamily: "Outfit" }}
              >
                {value}
              </div>
            </div>
          ))}
        </div>

        {/* Controls */}
        <div className="mt-8 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 bg-white border border-[#E5E2DC] rounded-full px-4 py-2 w-full sm:w-auto">
            <Search className="w-4 h-4 text-[#5C5C5C]" />
            <input
              data-testid="admin-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name or role"
              className="bg-transparent outline-none text-sm w-56"
            />
          </div>
          <div className="flex items-center gap-1 bg-white border border-[#E5E2DC] rounded-full p-1">
            {[
              ["all", "All"],
              ["completed", "Completed"],
              ["in_progress", "Live"],
            ].map(([k, l]) => (
              <button
                key={k}
                data-testid={`admin-filter-${k}`}
                onClick={() => setFilter(k)}
                className={`px-4 py-1.5 rounded-full text-xs transition-all ${
                  filter === k
                    ? "bg-[#1A3626] text-[#F9F6F0]"
                    : "text-[#1C1C1C] hover:bg-[#F9F6F0]"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="mt-6 bg-white rounded-3xl border border-[#E5E2DC] overflow-hidden">
          <table className="w-full" data-testid="candidates-table">
            <thead>
              <tr className="text-left text-xs font-mono uppercase tracking-[0.2em] text-[#5C5C5C]">
                <th className="px-6 py-4">Candidate</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Score</th>
                <th className="px-6 py-4">Recommendation</th>
                <th className="px-6 py-4">Date</th>
                <th className="px-6 py-4"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-[#5C5C5C]">
                    Loading…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-[#5C5C5C]">
                    No candidates yet — <Link to="/setup" className="text-[#1A3626] underline">start the first one</Link>.
                  </td>
                </tr>
              ) : (
                filtered.map((r, i) => (
                  <motion.tr
                    key={r.session_id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="border-t border-[#E5E2DC] hover:bg-[#F9F6F0]/60 transition-colors"
                    data-testid={`candidate-row-${i}`}
                  >
                    <td className="px-6 py-4">
                      <div className="text-[#1A3626]" style={{ fontFamily: "Outfit" }}>
                        {r.candidate_name}
                      </div>
                      <div className="text-[10px] font-mono text-[#5C5C5C]">
                        {r.session_id.slice(0, 8)}…
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-[#1C1C1C]">{r.role}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-xs font-mono uppercase tracking-[0.2em] px-2.5 py-1 rounded-full ${
                          r.status === "completed"
                            ? "bg-[#1A3626]/10 text-[#1A3626]"
                            : "bg-[#C85A40]/10 text-[#C85A40]"
                        }`}
                      >
                        {r.status === "completed" ? "Completed" : "Live"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-[#1A3626]">
                      {r.overall_score != null ? r.overall_score.toFixed(1) : "—"}
                    </td>
                    <td className="px-6 py-4">
                      {r.recommendation ? (
                        <span className={`text-xs px-2.5 py-1 rounded-full ${REC_STYLES[r.recommendation] || "bg-[#F9F6F0]"}`}>
                          {r.recommendation}
                        </span>
                      ) : (
                        <span className="text-xs text-[#5C5C5C]">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-xs font-mono text-[#5C5C5C]">
                      {new Date(r.created_at).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      {r.status === "completed" ? (
                        <Link
                          to={`/report/${r.session_id}`}
                          data-testid={`view-report-${i}`}
                          className="inline-flex items-center gap-1 text-sm text-[#1A3626] hover:text-[#244934]"
                        >
                          View <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      ) : (
                        <span className="text-xs text-[#5C5C5C]">In progress</span>
                      )}
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
