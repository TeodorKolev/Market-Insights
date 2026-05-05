import type { AssetSnapshot } from "../api/types";

interface Props {
  asset: AssetSnapshot;
}

const fmt = (n: number, decimals = 2) =>
  n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export function AssetCard({ asset }: Props) {
  const changeColor = asset.price_change_pct_24h >= 0 ? "#16a34a" : "#dc2626";

  return (
    <div style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 20, background: "#fff" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 12, marginBottom: 16 }}>
        <h2 style={{ margin: 0, fontSize: 24 }}>{asset.name}</h2>
        <span style={{ color: "#6b7280", fontSize: 16 }}>{asset.symbol}</span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Stat label="Price" value={`$${fmt(asset.current_price)}`} />
        <Stat
          label="24h Change"
          value={`${asset.price_change_pct_24h >= 0 ? "+" : ""}${fmt(asset.price_change_pct_24h)}%`}
          valueStyle={{ color: changeColor, fontWeight: 600 }}
        />
        <Stat label="Market Cap" value={`$${fmtLarge(asset.market_cap)}`} />
        <Stat label="24h Volume" value={`$${fmtLarge(asset.volume_24h)}`} />
        <Stat label="24h High" value={`$${fmt(asset.high_24h)}`} />
        <Stat label="24h Low" value={`$${fmt(asset.low_24h)}`} />
      </div>

      <p style={{ margin: "12px 0 0", fontSize: 12, color: "#9ca3af" }}>
        Updated: {new Date(asset.last_updated).toLocaleString()}
      </p>
    </div>
  );
}

function Stat({
  label,
  value,
  valueStyle,
}: {
  label: string;
  value: string;
  valueStyle?: React.CSSProperties;
}) {
  return (
    <div>
      <p style={{ margin: 0, fontSize: 12, color: "#6b7280" }}>{label}</p>
      <p style={{ margin: 0, fontSize: 18, fontWeight: 500, ...valueStyle }}>{value}</p>
    </div>
  );
}

function fmtLarge(n: number): string {
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  return n.toLocaleString();
}
