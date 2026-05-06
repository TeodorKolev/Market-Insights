import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "./client";
import type { AssetSnapshot, AIPrediction } from "./types";

export function useMarketData(symbol: string | null) {
  return useQuery<AssetSnapshot, Error>({
    queryKey: ["market", symbol],
    queryFn: () => apiFetch<AssetSnapshot>(`/api/market/${encodeURIComponent(symbol!)}`),
    enabled: !!symbol,
    retry: 1,
    staleTime: 60_000,
  });
}

export function usePrediction(asset: AssetSnapshot | null) {
  return useQuery<AIPrediction, Error>({
    queryKey: ["prediction", asset?.symbol],
    queryFn: () =>
      apiFetch<AIPrediction>("/api/predict", {
        method: "POST",
        body: JSON.stringify(asset),
      }),
    enabled: !!asset,
    retry: 0,
    staleTime: 55 * 60_000,
  });
}
