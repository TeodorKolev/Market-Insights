import { useState } from "react";
import { User } from "oidc-client-ts";
import { SearchForm } from "../components/SearchForm";
import { AssetCard } from "../components/AssetCard";
import { PredictionCard } from "../components/PredictionCard";
import { useMarketData, usePrediction } from "../api/search";
import { userManager } from "../auth/oidc";

interface Props {
  user: User;
}

export function DashboardPage({ user }: Props) {
  const [symbol, setSymbol] = useState<string | null>(null);

  const market = useMarketData(symbol);
  const prediction = usePrediction(market.data ?? null);

  return (
    <div style={{ minHeight: "100vh", background: "#f9fafb" }}>
      <header
        style={{
          background: "#1e293b",
          color: "#fff",
          padding: "12px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <h1 style={{ margin: 0, fontSize: 20 }}>Market Insights</h1>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ fontSize: 14 }}>
            {user.profile.given_name ?? user.profile.preferred_username}
          </span>
          <button
            onClick={() => userManager.signoutRedirect()}
            style={{
              padding: "6px 14px",
              borderRadius: 6,
              border: "1px solid #94a3b8",
              background: "transparent",
              color: "#fff",
              cursor: "pointer",
              fontSize: 13,
            }}
          >
            Sign out
          </button>
        </div>
      </header>

      <main style={{ maxWidth: 640, margin: "40px auto", padding: "0 16px" }}>
        <SearchForm onSearch={setSymbol} isLoading={market.isLoading} />

        {!symbol && (
          <p style={{ textAlign: "center", color: "#9ca3af", marginTop: 48 }}>
            Enter a crypto symbol above to get started (e.g. BTC, ETH, SOL).
          </p>
        )}

        {/* Market data section */}
        {symbol && (
          <div style={{ marginTop: 24 }}>
            {market.isLoading && (
              <div style={skeletonStyle}>
                <p style={{ margin: 0, color: "#6b7280" }}>Fetching market data…</p>
              </div>
            )}
            {market.isError && (
              <div style={errorStyle}>{market.error.message}</div>
            )}
            {market.data && <AssetCard asset={market.data} />}
          </div>
        )}

        {/* AI prediction section — fires in parallel, has its own loader */}
        {symbol && (
          <div style={{ marginTop: 16 }}>
            {prediction.isLoading && (
              <div style={{ ...skeletonStyle, borderStyle: "dashed" }}>
                <p style={{ margin: 0, color: "#6b7280" }}>
                  Generating AI outlook… <span style={{ fontSize: 12 }}>(this takes ~15s)</span>
                </p>
              </div>
            )}
            {prediction.isError && (
              <p style={{ color: "#9ca3af", fontSize: 14, marginTop: 4 }}>
                AI outlook unavailable.
              </p>
            )}
            {prediction.data && <PredictionCard prediction={prediction.data} />}
          </div>
        )}
      </main>
    </div>
  );
}

const skeletonStyle: React.CSSProperties = {
  padding: 20,
  border: "1px solid #e5e7eb",
  borderRadius: 10,
  background: "#fff",
  textAlign: "center",
};

const errorStyle: React.CSSProperties = {
  padding: 14,
  background: "#fef2f2",
  border: "1px solid #fca5a5",
  borderRadius: 8,
  color: "#dc2626",
};
