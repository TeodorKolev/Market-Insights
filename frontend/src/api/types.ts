export interface AssetSnapshot {
  symbol: string;
  coingecko_id: string;
  name: string;
  current_price: number;
  price_change_24h: number;
  price_change_pct_24h: number;
  market_cap: number;
  volume_24h: number;
  high_24h: number;
  low_24h: number;
  last_updated: string;
}

export interface AIPrediction {
  symbol: string;
  sentiment: "bullish" | "bearish" | "neutral";
  summary: string;
  disclaimer: string;
  generated_at: string;
  model_used: string;
}

export interface MarketInsightResponse {
  asset: AssetSnapshot;
  prediction: AIPrediction | null;
}
