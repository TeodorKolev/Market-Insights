import { render, screen } from "@testing-library/react";
import { AssetCard, AssetCardSkeleton } from "../AssetCard";
import type { AssetSnapshot } from "../../api/types";

const baseAsset: AssetSnapshot = {
  symbol: "BTC",
  coingecko_id: "bitcoin",
  name: "Bitcoin",
  current_price: 50000,
  price_change_24h: 500,
  price_change_pct_24h: 1.0,
  market_cap: 1_000_000_000_000,
  volume_24h: 30_000_000_000,
  high_24h: 51000,
  low_24h: 49000,
  last_updated: "2024-01-01T00:00:00Z",
};

describe("AssetCard", () => {
  it("renders asset name and symbol", () => {
    render(<AssetCard asset={baseAsset} />);
    expect(screen.getByText("Bitcoin")).toBeInTheDocument();
    expect(screen.getByText("BTC")).toBeInTheDocument();
  });

  it("renders current price", () => {
    render(<AssetCard asset={baseAsset} />);
    expect(screen.getByText("$50,000.00")).toBeInTheDocument();
  });

  it("shows upward arrow and green badge for positive change", () => {
    render(<AssetCard asset={baseAsset} />);
    expect(screen.getByText(/▲/)).toBeInTheDocument();
    expect(screen.getByText(/1.00%/)).toBeInTheDocument();
  });

  it("shows downward arrow for negative change", () => {
    const bearishAsset = { ...baseAsset, price_change_pct_24h: -2.5 };
    render(<AssetCard asset={bearishAsset} />);
    expect(screen.getByText(/▼/)).toBeInTheDocument();
    expect(screen.getByText(/2.50%/)).toBeInTheDocument();
  });

  it("renders all four stat boxes", () => {
    render(<AssetCard asset={baseAsset} />);
    expect(screen.getByText("Market Cap")).toBeInTheDocument();
    expect(screen.getByText("24h Volume")).toBeInTheDocument();
    expect(screen.getByText("24h High")).toBeInTheDocument();
    expect(screen.getByText("24h Low")).toBeInTheDocument();
  });

  it("formats large market cap with T suffix", () => {
    render(<AssetCard asset={baseAsset} />);
    expect(screen.getByText("$1.00T")).toBeInTheDocument();
  });

  it("formats volume with B suffix", () => {
    render(<AssetCard asset={baseAsset} />);
    expect(screen.getByText("$30.00B")).toBeInTheDocument();
  });

  it("renders low price in fractional format for sub-cent values", () => {
    const microAsset = { ...baseAsset, low_24h: 0.000123 };
    render(<AssetCard asset={microAsset} />);
    expect(screen.getByText("$0.000123")).toBeInTheDocument();
  });
});

describe("AssetCardSkeleton", () => {
  it("renders without crashing", () => {
    const { container } = render(<AssetCardSkeleton />);
    expect(container.firstChild).toBeInTheDocument();
  });

  it("has animate-pulse class", () => {
    const { container } = render(<AssetCardSkeleton />);
    expect(container.querySelector(".animate-pulse")).toBeInTheDocument();
  });
});
