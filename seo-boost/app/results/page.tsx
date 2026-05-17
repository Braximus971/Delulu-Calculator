"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import type { SeoReport, SeoCheck } from "../api/analyze/route";

function ScoreRing({ score }: { score: number }) {
  const color = score >= 70 ? "#10b981" : score >= 40 ? "#f59e0b" : "#ef4444";
  const r = 54;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;

  return (
    <div className="flex flex-col items-center gap-2">
      <svg width="140" height="140" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#1e293b" strokeWidth="12" />
        <circle
          cx="70" cy="70" r={r} fill="none"
          stroke={color} strokeWidth="12"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          transform="rotate(-90 70 70)"
          style={{ transition: "stroke-dasharray 0.8s ease" }}
        />
        <text x="70" y="75" textAnchor="middle" fill="white" fontSize="28" fontWeight="bold">{score}</text>
        <text x="70" y="95" textAnchor="middle" fill="#64748b" fontSize="11">/100</text>
      </svg>
      <span className="text-sm font-medium" style={{ color }}>
        {score >= 70 ? "Bon score" : score >= 40 ? "À améliorer" : "Critique"}
      </span>
    </div>
  );
}

function CheckItem({ check }: { check: SeoCheck }) {
  const icons = { good: "✅", warning: "⚠️", error: "❌" };
  const colors = {
    good: "border-emerald-500/20 bg-emerald-500/5",
    warning: "border-amber-500/20 bg-amber-500/5",
    error: "border-red-500/20 bg-red-500/5",
  };

  return (
    <div className={`rounded-xl border p-4 ${colors[check.status]}`}>
      <div className="flex items-start gap-3">
        <span className="text-lg mt-0.5">{icons[check.status]}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-semibold text-white text-sm">{check.label}</span>
            <span className="text-xs text-slate-400 font-mono truncate max-w-[200px]">{check.value}</span>
          </div>
          <p className="text-slate-400 text-xs mt-1 leading-relaxed">{check.tip}</p>
        </div>
      </div>
    </div>
  );
}

function ResultsContent() {
  const params = useSearchParams();
  const router = useRouter();
  const raw = params.get("data");

  if (!raw) {
    router.push("/");
    return null;
  }

  let report: SeoReport;
  try {
    report = JSON.parse(decodeURIComponent(raw));
  } catch {
    router.push("/");
    return null;
  }

  const { url, score, checks, summary } = report;
  const domain = new URL(url).hostname;

  return (
    <main className="min-h-screen bg-slate-950 text-white py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-2">
          <p className="text-slate-400 text-sm">Rapport SEO pour</p>
          <h1 className="text-2xl font-bold text-emerald-400 break-all">{domain}</h1>
        </div>

        {/* Score card */}
        <div className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-8 text-center space-y-6">
          <ScoreRing score={score} />
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Réussis", value: summary.good, color: "text-emerald-400" },
              { label: "Avertissements", value: summary.warning, color: "text-amber-400" },
              { label: "Erreurs", value: summary.error, color: "text-red-400" },
            ].map((s) => (
              <div key={s.label} className="space-y-1">
                <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
                <p className="text-xs text-slate-500">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Checks */}
        <div className="space-y-3">
          <h2 className="font-bold text-lg">Détail de l&apos;analyse</h2>
          {checks.map((c) => <CheckItem key={c.id} check={c} />)}
        </div>

        {/* CTA */}
        <div className="bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 border border-emerald-500/20 rounded-2xl p-6 text-center space-y-4">
          <h3 className="font-bold text-lg">Vous voulez corriger tout ça automatiquement ?</h3>
          <p className="text-slate-400 text-sm">Passez en SEO Boost Premium — notre outil corrige et optimise votre site en un clic.</p>
          <button className="px-8 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 font-bold transition-all duration-200 hover:scale-105">
            Booster mon site — 9,90€/mois
          </button>
        </div>

        {/* Analyse another */}
        <div className="text-center">
          <button
            onClick={() => router.push("/")}
            className="text-slate-400 hover:text-white text-sm underline underline-offset-4 transition-colors"
          >
            ← Analyser un autre site
          </button>
        </div>
      </div>
    </main>
  );
}

export default function ResultsPage() {
  return (
    <Suspense>
      <ResultsContent />
    </Suspense>
  );
}
