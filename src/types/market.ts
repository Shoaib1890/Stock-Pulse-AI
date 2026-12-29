export type SentimentLabel = "positive" | "negative" | "neutral";

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  pubDate: string | null;
  time?: string;
  summary: string;
  url?: string | null;
  stocks: string[];
  sentiment?: SentimentLabel | null;
  confidence?: number | null;
  sentimentReason?: string | null;
}

export interface NewsPage {
  items: NewsItem[];
  page: number;
  pageSize: number;
  total: number;
  sources: string[];
  hasMore: boolean;
  cachedAt: string | null;
}

export interface StockQuote {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  previousClose?: number;
  change: number;
  changePercent: number;
  dayHigh?: number | null;
  dayLow?: number | null;
  fiftyTwoWeekHigh?: number | null;
  fiftyTwoWeekLow?: number | null;
  volume?: number | null;
  currency?: string;
  exchange?: string;
  sparkline?: number[];
  updatedAt?: string;
}

export interface PortfolioHolding extends StockQuote {
  quantity: number;
  avgPrice: number;
}

export interface StockSearchResult {
  symbol: string;
  name: string;
  sector: string;
}

export interface ChartPoint {
  time: string;
  price: number;
  volume: number;
}

export type ChartRange = "1d" | "5d" | "1mo" | "6mo" | "1y";

export interface StockDetail {
  quote: StockQuote;
  range: ChartRange;
  rangeChange: number;
  rangeChangePercent: number;
  history: ChartPoint[];
}

export interface MarketIndex {
  id: string;
  label: string;
  price: number;
  change: number;
  changePercent: number;
}

export interface IndicesResponse {
  indices: MarketIndex[];
  marketOpen: boolean;
  updatedAt: string;
}

export interface SentimentSummaryItem {
  headline: string;
  sentiment: SentimentLabel;
  confidence: number;
  reason: string;
}

export interface SentimentAnalysis {
  overall: SentimentLabel;
  confidence: number;
  counts: {
    positive: number;
    neutral: number;
    negative: number;
  };
  summary: SentimentSummaryItem[];
}

export interface CopilotSource {
  index: number;
  id: string;
  title: string;
  source: string;
  url?: string | null;
  stocks?: string[];
}

export interface HealthResponse {
  status: string;
  uptimeSeconds: number;
  models: {
    sentiment: string;
    copilot: string;
  };
  aiConfigured: boolean;
  timestamp: string;
}

export interface TrendingStock {
  symbol: string;
  name: string;
  sector: string;
  mentions: number;
  latestHeadline: string;
  latestSource: string;
  latestPubDate: string | null;
}

export interface TrendingResponse {
  trending: TrendingStock[];
  articleCount: number;
  updatedAt: string;
}
