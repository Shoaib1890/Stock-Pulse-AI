import type {
  ChartRange,
  CopilotSource,
  HealthResponse,
  IndicesResponse,
  NewsItem,
  NewsPage,
  SentimentSummaryItem,
  StockDetail,
  StockQuote,
  StockSearchResult,
  TrendingResponse,
} from "@/types/market";

export const BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error) message = errBody.error;
    } catch {
      // ignore json parse failure on non-json error body
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>("/health");
}

export function fetchMarketIndices(): Promise<IndicesResponse> {
  return requestJson<IndicesResponse>("/stock/indices");
}

export async function searchStocks(query: string): Promise<StockSearchResult[]> {
  const data = await requestJson<{ results: StockSearchResult[] }>(
    `/stock/search?q=${encodeURIComponent(query)}`
  );
  return data.results || [];
}

export function fetchStockQuote(symbol: string): Promise<StockQuote> {
  return requestJson<StockQuote>("/stock", {
    method: "POST",
    body: JSON.stringify({ symbol }),
  });
}

export async function fetchBatchQuotes(
  symbols: string[]
): Promise<{ quotes: StockQuote[]; failed: string[] }> {
  if (symbols.length === 0) return { quotes: [], failed: [] };
  return requestJson<{ quotes: StockQuote[]; failed: string[] }>("/stock/quotes", {
    method: "POST",
    body: JSON.stringify({ symbols }),
  });
}

export function fetchStockDetail(
  symbol: string,
  range: ChartRange = "1mo"
): Promise<StockDetail> {
  return requestJson<StockDetail>(
    `/stock/${encodeURIComponent(symbol)}?range=${encodeURIComponent(range)}`
  );
}

export function fetchNewsPage(params: {
  page?: number;
  source?: string;
  q?: string;
  symbol?: string;
  refresh?: boolean;
}): Promise<NewsPage> {
  const sp = new URLSearchParams();
  sp.set("page", String(params.page || 1));
  if (params.source && params.source !== "all") sp.set("source", params.source);
  if (params.q?.trim()) sp.set("q", params.q.trim());
  if (params.symbol?.trim()) sp.set("symbol", params.symbol.trim());
  if (params.refresh) sp.set("refresh", "true");
  return requestJson<NewsPage>(`/news?${sp.toString()}`);
}

export function fetchStockNews(symbol: string): Promise<NewsItem[]> {
  return requestJson<NewsItem[]>(`/news/for-stock/${encodeURIComponent(symbol)}`);
}

export function fetchPortfolioNews(symbols: string[]): Promise<NewsItem[]> {
  if (symbols.length === 0) return Promise.resolve([]);
  return requestJson<NewsItem[]>(
    `/news/portfolio?symbols=${encodeURIComponent(symbols.join(","))}`
  );
}

export function fetchTrendingStocks(limit = 8): Promise<TrendingResponse> {
  return requestJson<TrendingResponse>(`/news/trending?limit=${limit}`);
}

export async function analyzeSentiment(
  headlines: string[]
): Promise<SentimentSummaryItem[]> {
  if (headlines.length === 0) return [];
  const data = await requestJson<{ sentiment: SentimentSummaryItem[] }>(
    "/sentiment",
    {
      method: "POST",
      body: JSON.stringify({ headlines: headlines.slice(0, 20) }),
    }
  );
  return Array.isArray(data.sentiment) ? data.sentiment : [];
}

async function consumeSseStream(
  res: Response,
  handlers: {
    onEvent: (event: string, data: Record<string, unknown>) => void;
  }
) {
  if (!res.ok) {
    let msg = `Stream failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) msg = body.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }

  const reader = res.body?.getReader();
  if (!reader) throw new Error("Streaming is not supported in this browser");

  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() || "";

    for (const block of blocks) {
      const lines = block.split("\n");
      let eventName = "message";
      let dataStr = "";
      for (const line of lines) {
        if (line.startsWith("event:")) eventName = line.slice(6).trim();
        else if (line.startsWith("data:")) dataStr += line.slice(5).trim();
      }
      if (!dataStr) continue;
      let parsed: Record<string, unknown> | null = null;
      try {
        parsed = JSON.parse(dataStr) as Record<string, unknown>;
      } catch {
        // ignore malformed JSON chunk
      }
      if (parsed) {
        handlers.onEvent(eventName, parsed);
      }
    }
  }
}

export async function streamAiBrief(options: {
  portfolio: { symbol: string; price?: number; changePercent?: number }[];
  headlines: { title: string; source?: string; stocks?: string[] }[];
  onDelta: (text: string) => void;
  signal?: AbortSignal;
}) {
  const res = await fetch(`${BASE_URL}/ai/brief`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      portfolio: options.portfolio,
      headlines: options.headlines.slice(0, 14),
    }),
    signal: options.signal,
  });

  await consumeSseStream(res, {
    onEvent: (event, data) => {
      if (event === "delta" && typeof data.text === "string") {
        options.onDelta(data.text);
      } else if (event === "error") {
        throw new Error(String(data.message || "AI brief generation failed"));
      }
    },
  });
}

export async function streamAiAsk(options: {
  question: string;
  portfolio: string[];
  onSources: (sources: CopilotSource[]) => void;
  onDelta: (text: string) => void;
  signal?: AbortSignal;
}) {
  const res = await fetch(`${BASE_URL}/ai/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question: options.question,
      portfolio: options.portfolio,
    }),
    signal: options.signal,
  });

  await consumeSseStream(res, {
    onEvent: (event, data) => {
      if (event === "sources" && Array.isArray(data.sources)) {
        options.onSources(data.sources as CopilotSource[]);
      } else if (event === "delta" && typeof data.text === "string") {
        options.onDelta(data.text);
      } else if (event === "error") {
        throw new Error(String(data.message || "AI copilot failed"));
      }
    },
  });
}
