import { useState } from "react";
import { User } from "oidc-client-ts";
import { SearchForm } from "../components/SearchForm";
import { AssetCard, AssetCardSkeleton } from "../components/AssetCard";
import { PredictionCard, PredictionCardSkeleton } from "../components/PredictionCard";
import { useMarketData, usePrediction } from "../api/search";
import { userManager } from "../auth/oidc";

interface Props {
  user: User;
}

const QUICK_SYMBOLS = ["BTC", "ETH", "SOL", "BNB", "XRP"];

export function DashboardPage({ user }: Props) {
  const [symbol, setSymbol] = useState<string | null>(null);

  const market = useMarketData(symbol);
  const prediction = usePrediction(market.data ?? null);

  return (
    <div className="min-h-screen bg-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-700/60 bg-slate-900/90 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">📊</span>
            <h1 className="text-white font-semibold text-base">Market Insights</h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-slate-400 text-sm hidden sm:block">
              {user.profile.given_name ?? user.profile.preferred_username}
            </span>
            <button
              onClick={() => userManager.signoutRedirect()}
              className="px-3 py-1.5 rounded-lg border border-slate-600 text-slate-300 text-sm hover:bg-slate-700 hover:border-slate-500 active:bg-slate-600 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="bg-gradient-to-b from-slate-800 to-slate-900 pt-10 pb-8 px-4">
        <div className="max-w-xl mx-auto text-center mb-6">
          <h2 className="text-2xl font-bold text-white mb-1">Crypto Market Insights</h2>
          <p className="text-slate-400 text-sm">Real-time prices · AI-powered outlooks</p>
        </div>
        <div className="max-w-xl mx-auto">
          <SearchForm onSearch={setSymbol} isLoading={market.isLoading} />
          {!symbol && (
            <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
              {QUICK_SYMBOLS.map((s) => (
                <button
                  key={s}
                  onClick={() => setSymbol(s)}
                  className="px-3 py-1 rounded-full bg-slate-700 text-slate-300 text-xs font-medium hover:bg-slate-600 hover:text-white transition-colors border border-slate-600"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <main className="max-w-xl mx-auto px-4 pb-16">
        {!symbol && (
          <div className="text-center mt-10">
            <p className="text-slate-500 text-sm">
              Enter a symbol or pick one above to get started.
            </p>
          </div>
        )}

        {symbol && (
          <div className="space-y-4">
            {market.isLoading && <AssetCardSkeleton />}
            {market.isError && (
              <div className="rounded-xl border border-red-800/60 bg-red-950/40 p-4 flex items-start gap-3">
                <span className="text-red-400 text-lg shrink-0">⚠</span>
                <div>
                  <p className="text-red-400 font-medium text-sm">Failed to fetch market data</p>
                  <p className="text-red-500/70 text-xs mt-1">{market.error.message}</p>
                </div>
              </div>
            )}
            {market.data && <AssetCard asset={market.data} />}

            {prediction.isLoading && <PredictionCardSkeleton />}
            {prediction.isError && (
              <div className="rounded-xl border border-slate-700 bg-slate-800/40 p-4 text-center">
                <p className="text-slate-500 text-sm">AI outlook unavailable</p>
              </div>
            )}
            {prediction.data && <PredictionCard prediction={prediction.data} />}
          </div>
        )}
      </main>
    </div>
  );
}
