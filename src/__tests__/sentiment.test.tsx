import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { computeSentimentAnalysis } from "@/hooks/useMarketData";
import NewsCard from "@/components/NewsCard";
import type { NewsItem } from "@/types/market";

describe("computeSentimentAnalysis", () => {
  it("computes bullish overall tilt, counts, and average confidence", () => {
    const result = computeSentimentAnalysis([
      { headline: "TCS wins major US bank deal", sentiment: "positive", confidence: 90, reason: "Strong order book" },
      { headline: "HDFC Bank posts steady NIM", sentiment: "positive", confidence: 80, reason: "Margins stable" },
      { headline: "IT sector faces mild FX headwind", sentiment: "negative", confidence: 70, reason: "Currency drag" },
    ]);

    expect(result.overall).toBe("positive");
    expect(result.confidence).toBe(80);
    expect(result.counts).toEqual({ positive: 2, neutral: 0, negative: 1 });
  });

  it("computes neutral overall tilt when bullish and bearish headlines balance", () => {
    const result = computeSentimentAnalysis([
      { headline: "A", sentiment: "positive", confidence: 88, reason: "Up" },
      { headline: "B", sentiment: "negative", confidence: 72, reason: "Down" },
    ]);
    expect(result.overall).toBe("neutral");
    expect(result.confidence).toBe(80);
  });
});

describe("NewsCard", () => {
  const baseNews: NewsItem = {
    id: "1",
    title: "Reliance Jio expands 5G footprint across tier-2 Indian cities",
    source: "ET Markets",
    pubDate: new Date().toISOString(),
    summary: "Telecom expansion boosts subscriber additions.",
    url: "https://example.com/news/1",
    stocks: ["RELIANCE", "BHARTIARTL"],
    sentiment: null,
    confidence: null,
  };

  it("does not show a fake Neutral badge when sentiment is unscored", () => {
    const onAnalyze = vi.fn();
    render(
      <NewsCard
        news={baseNews}
        showStocks
        onAnalyzeHeadline={onAnalyze}
      />
    );

    expect(screen.queryByText("Neutral")).not.toBeInTheDocument();
    const scoreBtn = screen.getByRole("button", { name: /score ai/i });
    fireEvent.click(scoreBtn);
    expect(onAnalyze).toHaveBeenCalledWith(baseNews.title);
  });

  it("renders scored sentiment badge and invokes onSelectStock when a ticker chip is clicked", () => {
    const onSelectStock = vi.fn();
    render(
      <NewsCard
        news={{
          ...baseNews,
          sentiment: "positive",
          confidence: 91,
          sentimentReason: "5G expansion supports ARPU growth.",
        }}
        showStocks
        onSelectStock={onSelectStock}
      />
    );

    expect(screen.getByText(/Bullish · 91%/i)).toBeInTheDocument();
    expect(screen.getByText(/5G expansion supports ARPU growth/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText("RELIANCE"));
    expect(onSelectStock).toHaveBeenCalledWith("RELIANCE");
  });
});
