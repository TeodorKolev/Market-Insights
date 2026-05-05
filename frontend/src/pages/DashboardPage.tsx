import { useState } from "react";
import { User } from "oidc-client-ts";
import { SearchForm } from "../components/SearchForm";
import { AssetCard } from "../components/AssetCard";
import { PredictionCard } from "../components/PredictionCard";
import { useMarketInsight } from "../api/search";
import { userManager } from "../auth/oidc";

interface Props {
  user: User;
}

export function DashboardPage({ user }: Props) {
  const [symbol, setSymbol] = useState<string | null>(null);
  const { data, isLoading, isError, error } = useMarketInsight(symbol);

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
        <SearchForm onSearch={setSymbol} isLoading={isLoading} />

        {isLoading && (
          <p style={{ textAlign: "center", color: "#6b7280", marginTop: 32 }}>
            Fetching market data…
          </p>
        )}

        {isError && (
          <div
            style={{
              marginTop: 20,
              padding: 14,
              background: "#fef2f2",
              border: "1px solid #fca5a5",
              borderRadius: 8,
              color: "#dc2626",
            }}
          >
            {error.message}
          </div>
        )}

        {data && !isLoading && (
          <div style={{ marginTop: 24 }}>
            <AssetCard asset={data.asset} />
            {data.prediction && <PredictionCard prediction={data.prediction} />}
            {!data.prediction && (
              <p style={{ color: "#9ca3af", fontSize: 14, marginTop: 12 }}>
                AI prediction unavailable for this asset.
              </p>
            )}
          </div>
        )}

        {!symbol && !isLoading && (
          <p style={{ textAlign: "center", color: "#9ca3af", marginTop: 48 }}>
            Enter a crypto symbol above to get started (e.g. BTC, ETH, SOL).
          </p>
        )}
      </main>
    </div>
  );
}
