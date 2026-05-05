import type { AIPrediction } from "../api/types";

interface Props {
  prediction: AIPrediction;
}

const sentimentColor = {
  bullish: "#16a34a",
  bearish: "#dc2626",
  neutral: "#ca8a04",
};

const sentimentEmoji = {
  bullish: "📈",
  bearish: "📉",
  neutral: "➡️",
};

export function PredictionCard({ prediction }: Props) {
  const color = sentimentColor[prediction.sentiment];

  return (
    <div
      style={{
        border: `1px solid ${color}`,
        borderRadius: 10,
        padding: 20,
        background: "#fff",
        marginTop: 16,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        <span style={{ fontSize: 20 }}>{sentimentEmoji[prediction.sentiment]}</span>
        <h3 style={{ margin: 0, color, textTransform: "capitalize" }}>
          AI Outlook: {prediction.sentiment}
        </h3>
      </div>

      <p style={{ margin: "0 0 12px", lineHeight: 1.6 }}>{prediction.summary}</p>

      <p style={{ margin: 0, fontSize: 12, color: "#9ca3af" }}>
        {prediction.disclaimer} &middot; Model: {prediction.model_used} &middot;{" "}
        {new Date(prediction.generated_at).toLocaleString()}
      </p>
    </div>
  );
}
