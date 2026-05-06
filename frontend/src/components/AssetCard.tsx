import type { AssetSnapshot } from "../api/types";

interface Props {
  asset: AssetSnapshot;
}

function fmt(n: number): string {
  if (n < 0.01) return n.toLocaleString("en-US", { minimumFractionDigits: 6, maximumFractionDigits: 6 });
  if (n < 1) return n.toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtLarge(n: number): string {
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  return n.toLocaleString();
}

export function AssetCard({ asset }: Props) {
  const isPositive = asset.price_change_pct_24h >= 0;

  return (
    <div className="rounded-2xl bg-slate-800 border border-slate-700 p-6 shadow-xl">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-white text-2xl font-bold leading-tight">{asset.name}</h2>
          <span className="text-slate-400 text-sm font-medium tracking-wide">{asset.symbol}</span>
        </div>
        <div className="text-right">
          <p className="text-white text-3xl font-bold">${fmt(asset.current_price)}</p>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-semibold mt-1 ${
              isPositive
                ? "bg-emerald-950 text-emerald-400"
                : "bg-red-950 text-red-400"
            }`}
          >
            {isPositive ? "▲" : "▼"} {Math.abs(asset.price_change_pct_24h).toFixed(2)}%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatBox label="Market Cap" value={`$${fmtLarge(asset.market_cap)}`} />
        <StatBox label="24h Volume" value={`$${fmtLarge(asset.volume_24h)}`} />
        <StatBox label="24h High" value={`$${fmt(asset.high_24h)}`} />
        <StatBox label="24h Low" value={`$${fmt(asset.low_24h)}`} />
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Updated {new Date(asset.last_updated).toLocaleString()}
      </p>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-slate-900/60 rounded-xl p-3 border border-slate-700/50">
      <p className="text-slate-500 text-xs mb-1">{label}</p>
      <p className="text-white font-semibold">{value}</p>
    </div>
  );
}

export function AssetCardSkeleton() {
  return (
    <div className="rounded-2xl bg-slate-800 border border-slate-700 p-6 animate-pulse">
      <div className="flex items-start justify-between mb-6">
        <div className="space-y-2">
          <div className="h-7 w-36 bg-slate-700 rounded-lg" />
          <div className="h-4 w-10 bg-slate-700 rounded" />
        </div>
        <div className="space-y-2 flex flex-col items-end">
          <div className="h-9 w-32 bg-slate-700 rounded-lg" />
          <div className="h-5 w-20 bg-slate-700 rounded-full" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="bg-slate-900/60 rounded-xl p-3 border border-slate-700/50 space-y-2">
            <div className="h-3 w-20 bg-slate-700 rounded" />
            <div className="h-5 w-24 bg-slate-700 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
