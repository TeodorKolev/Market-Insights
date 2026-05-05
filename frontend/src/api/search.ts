import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "./client";
import type { MarketInsightResponse } from "./types";

export function useMarketInsight(symbol: string | null) {
  return useQuery<MarketInsightResponse, Error>({
    queryKey: ["market-insight", symbol],
    queryFn: () =>
      apiFetch<MarketInsightResponse>(`/api/search?symbol=${encodeURIComponent(symbol!)}`),
    enabled: !!symbol,
    retry: 1,
    staleTime: 60_000, // 1 min — respect the 2-min backend cache
  });
}
