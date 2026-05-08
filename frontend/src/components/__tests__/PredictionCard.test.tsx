import { render, screen } from "@testing-library/react";
import { PredictionCard, PredictionCardSkeleton } from "../PredictionCard";
import type { AIPrediction } from "../../api/types";

const basePrediction: AIPrediction = {
  symbol: "BTC",
  sentiment: "bullish",
  summary: "Bitcoin shows strong upward momentum.",
  disclaimer: "Not financial advice.",
  generated_at: "2024-01-01T00:00:00Z",
  model_used: "gemini-test",
};

describe("PredictionCard", () => {
  it("renders summary text", () => {
    render(<PredictionCard prediction={basePrediction} />);
    expect(screen.getByText("Bitcoin shows strong upward momentum.")).toBeInTheDocument();
  });

  it("renders sentiment badge", () => {
    render(<PredictionCard prediction={basePrediction} />);
    expect(screen.getByText("bullish")).toBeInTheDocument();
  });

  it("renders model name", () => {
    render(<PredictionCard prediction={basePrediction} />);
    expect(screen.getByText(/gemini-test/)).toBeInTheDocument();
  });

  it("renders disclaimer", () => {
    render(<PredictionCard prediction={basePrediction} />);
    expect(screen.getByText("Not financial advice.")).toBeInTheDocument();
  });

  it("renders bullish icon", () => {
    render(<PredictionCard prediction={basePrediction} />);
    expect(screen.getByText("📈")).toBeInTheDocument();
  });

  it("renders bearish icon for bearish sentiment", () => {
    render(<PredictionCard prediction={{ ...basePrediction, sentiment: "bearish" }} />);
    expect(screen.getByText("📉")).toBeInTheDocument();
    expect(screen.getByText("bearish")).toBeInTheDocument();
  });

  it("renders neutral icon for neutral sentiment", () => {
    render(<PredictionCard prediction={{ ...basePrediction, sentiment: "neutral" }} />);
    expect(screen.getByText("➡️")).toBeInTheDocument();
    expect(screen.getByText("neutral")).toBeInTheDocument();
  });

  it("renders heading", () => {
    render(<PredictionCard prediction={basePrediction} />);
    expect(screen.getByText("AI Market Outlook")).toBeInTheDocument();
  });
});

describe("PredictionCardSkeleton", () => {
  it("renders loading text", () => {
    render(<PredictionCardSkeleton />);
    expect(screen.getByText("Generating AI outlook…")).toBeInTheDocument();
  });

  it("shows approximate time hint", () => {
    render(<PredictionCardSkeleton />);
    expect(screen.getByText("(~15s)")).toBeInTheDocument();
  });

  it("renders a spinner SVG", () => {
    const { container } = render(<PredictionCardSkeleton />);
    expect(container.querySelector("svg")).toBeInTheDocument();
  });
});
