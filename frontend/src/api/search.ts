import { useState, useEffect, useRef } from "react";
import { fetchEventSource } from "@microsoft/fetch-event-source";
import { getAccessToken } from "../auth/oidc";
import type { AssetSnapshot, AIPrediction } from "./types";

const BASE_URL = import.meta.env.VITE_API_BASE_URL as string;

export interface SearchState {
  market: AssetSnapshot | null;
  prediction: AIPrediction | null;
  marketLoading: boolean;
  predictionLoading: boolean;
  marketError: string | null;
  predictionError: string | null;
}

const IDLE: SearchState = {
  market: null,
  prediction: null,
  marketLoading: false,
  predictionLoading: false,
  marketError: null,
  predictionError: null,
};

export function useSearch(symbol: string | null): SearchState {
  const [state, setState] = useState<SearchState>(IDLE);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!symbol) {
      setState(IDLE);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState({
      ...IDLE,
      marketLoading: true,
      predictionLoading: true,
    });

    (async () => {
      const token = await getAccessToken();
      await fetchEventSource(
        `${BASE_URL}/api/search/${encodeURIComponent(symbol)}`,
        {
          headers: { Authorization: `Bearer ${token ?? ""}` },
          signal: controller.signal,
          openWhenHidden: true,
          onmessage(ev) {
            if (ev.event === "market") {
              setState((s) => ({
                ...s,
                market: JSON.parse(ev.data) as AssetSnapshot,
                marketLoading: false,
              }));
            } else if (ev.event === "prediction") {
              setState((s) => ({
                ...s,
                prediction: JSON.parse(ev.data) as AIPrediction,
                predictionLoading: false,
              }));
            } else if (ev.event === "error") {
              const { detail } = JSON.parse(ev.data);
              setState((s) => ({
                ...s,
                marketLoading: false,
                predictionLoading: false,
                marketError: detail,
              }));
            } else if (ev.event === "prediction_error") {
              setState((s) => ({
                ...s,
                predictionLoading: false,
                predictionError: JSON.parse(ev.data).detail,
              }));
            }
          },
          async onopen(response) {
            if (response.status === 401 || response.status === 403) {
              setState((s) => ({
                ...s,
                marketLoading: false,
                predictionLoading: false,
                marketError: "Session expired — please sign in again.",
              }));
              throw new Error("unauthorized");
            }
            if (!response.ok) {
              setState((s) => ({
                ...s,
                marketLoading: false,
                predictionLoading: false,
                marketError: `Server error (${response.status})`,
              }));
              throw new Error("server_error");
            }
          },
          onerror(err) {
            if ((err as Error).name !== "AbortError") {
              setState((s) => ({
                ...s,
                marketLoading: false,
                predictionLoading: false,
                marketError: "Connection failed",
              }));
            }
            throw err; // stop retrying
          },
        }
      );
    })();

    return () => {
      controller.abort();
    };
  }, [symbol]);

  return state;
}
