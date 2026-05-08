import { renderHook, act, waitFor } from "@testing-library/react";
import { vi, describe, it, expect, beforeEach } from "vitest";
import { useSearch } from "../search";

vi.mock("../../auth/oidc", () => ({
  getAccessToken: vi.fn().mockResolvedValue("test-token"),
}));

vi.mock("@microsoft/fetch-event-source", () => ({
  fetchEventSource: vi.fn(),
}));

import { fetchEventSource } from "@microsoft/fetch-event-source";
const mockFES = vi.mocked(fetchEventSource);

const assetData = {
  symbol: "BTC",
  coingecko_id: "bitcoin",
  name: "Bitcoin",
  current_price: 50000,
  price_change_24h: 500,
  price_change_pct_24h: 1.0,
  market_cap: 1e12,
  volume_24h: 3e10,
  high_24h: 51000,
  low_24h: 49000,
  last_updated: "2024-01-01T00:00:00Z",
};

const predictionData = {
  symbol: "BTC",
  sentiment: "bullish",
  summary: "Strong momentum.",
  disclaimer: "Not advice.",
  generated_at: "2024-01-01T00:00:00Z",
  model_used: "gemini-test",
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useSearch", () => {
  it("returns idle state when symbol is null", () => {
    const { result } = renderHook(() => useSearch(null));
    expect(result.current.market).toBeNull();
    expect(result.current.marketLoading).toBe(false);
    expect(result.current.predictionLoading).toBe(false);
  });

  it("starts in loading state when symbol is provided", async () => {
    mockFES.mockImplementation(() => new Promise(() => {})); // never resolves
    const { result } = renderHook(() => useSearch("BTC"));
    await waitFor(() => expect(result.current.marketLoading).toBe(true));
    expect(result.current.predictionLoading).toBe(true);
  });

  it("sets market data on market SSE event", async () => {
    mockFES.mockImplementation(async (_url, options: any) => {
      await options.onopen?.({ ok: true, status: 200 });
      options.onmessage?.({ event: "market", data: JSON.stringify(assetData) });
    });

    const { result } = renderHook(() => useSearch("BTC"));
    await waitFor(() => expect(result.current.market).not.toBeNull());

    expect(result.current.market?.symbol).toBe("BTC");
    expect(result.current.market?.current_price).toBe(50000);
    expect(result.current.marketLoading).toBe(false);
  });

  it("sets prediction data on prediction SSE event", async () => {
    mockFES.mockImplementation(async (_url, options: any) => {
      await options.onopen?.({ ok: true, status: 200 });
      options.onmessage?.({ event: "market", data: JSON.stringify(assetData) });
      options.onmessage?.({ event: "prediction", data: JSON.stringify(predictionData) });
    });

    const { result } = renderHook(() => useSearch("BTC"));
    await waitFor(() => expect(result.current.prediction).not.toBeNull());

    expect(result.current.prediction?.sentiment).toBe("bullish");
    expect(result.current.predictionLoading).toBe(false);
  });

  it("sets marketError on error SSE event", async () => {
    mockFES.mockImplementation(async (_url, options: any) => {
      await options.onopen?.({ ok: true, status: 200 });
      options.onmessage?.({ event: "error", data: JSON.stringify({ detail: "Asset not found" }) });
    });

    const { result } = renderHook(() => useSearch("BOGUS"));
    await waitFor(() => expect(result.current.marketError).toBe("Asset not found"));
    expect(result.current.marketLoading).toBe(false);
  });

  it("sets predictionError on prediction_error SSE event", async () => {
    mockFES.mockImplementation(async (_url, options: any) => {
      await options.onopen?.({ ok: true, status: 200 });
      options.onmessage?.({ event: "market", data: JSON.stringify(assetData) });
      options.onmessage?.({
        event: "prediction_error",
        data: JSON.stringify({ detail: "AI unavailable" }),
      });
    });

    const { result } = renderHook(() => useSearch("BTC"));
    await waitFor(() => expect(result.current.predictionError).toBe("AI unavailable"));
    expect(result.current.predictionLoading).toBe(false);
  });

  it("sets marketError on 401 response", async () => {
    mockFES.mockImplementation(async (_url, options: any) => {
      try {
        await options.onopen?.({ ok: false, status: 401 });
      } catch (_) {
        // onopen throws to abort the stream; swallow so the IIFE doesn't leak
      }
    });

    const { result } = renderHook(() => useSearch("BTC"));
    await waitFor(() => expect(result.current.marketError).toMatch(/session expired/i));
  });

  it("resets state and re-fetches when symbol changes", async () => {
    let callCount = 0;
    mockFES.mockImplementation(async (_url, options: any) => {
      callCount++;
      await options.onopen?.({ ok: true, status: 200 });
      options.onmessage?.({ event: "market", data: JSON.stringify(assetData) });
    });

    const { result, rerender } = renderHook(({ sym }) => useSearch(sym), {
      initialProps: { sym: "BTC" as string | null },
    });
    await waitFor(() => expect(result.current.market).not.toBeNull());

    rerender({ sym: "ETH" });
    await waitFor(() => expect(callCount).toBe(2));
  });

  it("resets to idle when symbol becomes null", async () => {
    mockFES.mockImplementation(async (_url, options: any) => {
      await options.onopen?.({ ok: true, status: 200 });
      options.onmessage?.({ event: "market", data: JSON.stringify(assetData) });
    });

    const { result, rerender } = renderHook(({ sym }) => useSearch(sym), {
      initialProps: { sym: "BTC" as string | null },
    });
    await waitFor(() => expect(result.current.market).not.toBeNull());

    act(() => rerender({ sym: null }));
    expect(result.current.market).toBeNull();
    expect(result.current.marketLoading).toBe(false);
  });
});
