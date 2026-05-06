import type { AIPrediction } from "../api/types";
import { Spinner } from "./Spinner";

interface Props {
  prediction: AIPrediction;
}

const sentimentConfig = {
  bullish: {
    icon: "📈",
    borderClass: "border-emerald-700",
    bgClass: "bg-emerald-950/30",
    badgeClass: "bg-emerald-900 text-emerald-300",
    headingClass: "text-emerald-400",
  },
  bearish: {
    icon: "📉",
    borderClass: "border-red-700",
    bgClass: "bg-red-950/30",
    badgeClass: "bg-red-900 text-red-300",
    headingClass: "text-red-400",
  },
  neutral: {
    icon: "➡️",
    borderClass: "border-amber-700",
    bgClass: "bg-amber-950/20",
    badgeClass: "bg-amber-900 text-amber-300",
    headingClass: "text-amber-400",
  },
};

export function PredictionCard({ prediction }: Props) {
  const cfg = sentimentConfig[prediction.sentiment];

  return (
    <div className={`rounded-2xl border ${cfg.borderClass} ${cfg.bgClass} p-6 shadow-xl`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{cfg.icon}</span>
          <h3 className={`font-semibold text-lg ${cfg.headingClass}`}>AI Market Outlook</h3>
        </div>
        <span className={`px-3 py-1 rounded-full text-sm font-semibold capitalize ${cfg.badgeClass}`}>
          {prediction.sentiment}
        </span>
      </div>

      <p className="text-slate-300 leading-relaxed mb-4">{prediction.summary}</p>

      <div className="border-t border-slate-700/60 pt-3 text-xs text-slate-500 space-y-1">
        <div className="flex gap-2 flex-wrap">
          <span>Model: {prediction.model_used}</span>
          <span>·</span>
          <span>{new Date(prediction.generated_at).toLocaleString()}</span>
        </div>
        <p className="text-slate-600">{prediction.disclaimer}</p>
      </div>
    </div>
  );
}

export function PredictionCardSkeleton() {
  return (
    <div className="rounded-2xl bg-slate-800 border border-slate-700 p-6">
      <div className="flex items-center gap-3 mb-5">
        <Spinner className="w-5 h-5 text-blue-400" />
        <p className="text-slate-300 font-medium">Generating AI outlook…</p>
        <span className="text-slate-500 text-sm">(~15s)</span>
      </div>
      <div className="space-y-2.5 animate-pulse">
        <div className="h-4 bg-slate-700 rounded w-full" />
        <div className="h-4 bg-slate-700 rounded w-5/6" />
        <div className="h-4 bg-slate-700 rounded w-4/5" />
        <div className="h-4 bg-slate-700 rounded w-3/4" />
      </div>
    </div>
  );
}
