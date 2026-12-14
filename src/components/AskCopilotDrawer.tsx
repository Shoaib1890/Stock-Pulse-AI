import { useState, useRef, useEffect } from "react";
import {
  ExternalLink,
  RefreshCw,
  Send,
  Sparkles,
  Square,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { streamAiAsk } from "@/lib/api";
import type { CopilotSource } from "@/types/market";

interface AskCopilotDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  portfolioSymbols: string[];
  onSelectStock: (symbol: string) => void;
  pendingQuestion?: string | null;
  onConsumePendingQuestion?: () => void;
}

interface Exchange {
  id: string;
  question: string;
  answer: string;
  sources: CopilotSource[];
  streaming: boolean;
  error?: string;
}

export function AskCopilotDrawer({
  open,
  onOpenChange,
  portfolioSymbols,
  onSelectStock,
  pendingQuestion,
  onConsumePendingQuestion,
}: AskCopilotDrawerProps) {
  const [input, setInput] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const isStreaming = exchanges.some((e) => e.streaming);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [exchanges]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  useEffect(() => {
    if (open && pendingQuestion && pendingQuestion.trim()) {
      const q = pendingQuestion.trim();
      onConsumePendingQuestion?.();
      void ask(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, pendingQuestion]);

  const suggestions = [
    portfolioSymbols.length > 0
      ? `What is driving ${portfolioSymbols.slice(0, 3).join(", ")} in today's news?`
      : "What are the biggest Indian market themes today?",
    "Are there any banking or RBI risks in today's headlines?",
    "Which IT or telecom stocks have positive catalysts today?",
    "Summarize the top market movers and risks from live feeds.",
  ];

  const ask = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || isStreaming) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const id = `${Date.now()}`;
    setInput("");
    setExchanges((prev) => [
      ...prev,
      { id, question, answer: "", sources: [], streaming: true },
    ]);

    try {
      await streamAiAsk({
        question,
        portfolio: portfolioSymbols,
        onSources: (sources) => {
          setExchanges((prev) =>
            prev.map((ex) => (ex.id === id ? { ...ex, sources } : ex))
          );
        },
        onDelta: (delta) => {
          setExchanges((prev) =>
            prev.map((ex) =>
              ex.id === id ? { ...ex, answer: ex.answer + delta } : ex
            )
          );
        },
        signal: controller.signal,
      });
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setExchanges((prev) =>
          prev.map((ex) =>
            ex.id === id
              ? {
                  ...ex,
                  error:
                    (err as Error).message || "Could not answer right now.",
                }
              : ex
          )
        );
      }
    } finally {
      setExchanges((prev) =>
        prev.map((ex) => (ex.id === id ? { ...ex, streaming: false } : ex))
      );
    }
  };

  const stop = () => {
    abortRef.current?.abort();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg flex flex-col p-0 bg-white dark:bg-[#090C10] border-neutral-200 dark:border-neutral-800"
      >
        <SheetHeader className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 text-left">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-sky-600 to-cyan-500 flex items-center justify-center">
              <Sparkles className="h-3.5 w-3.5 text-white" />
            </div>
            <div>
              <SheetTitle className="text-base font-bold text-neutral-900 dark:text-white">
                StockPulse Copilot
              </SheetTitle>
              <SheetDescription className="text-xs text-neutral-500 dark:text-neutral-400">
                News-grounded AI Q&amp;A with live source citations
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        {/* Conversation Area */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {exchanges.length === 0 ? (
            <div className="space-y-4 py-4">
              <div className="rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/80 dark:border-sky-900/60 p-4">
                <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  Ask anything about your tracked NSE holdings or today&apos;s
                  Indian market news. Every answer is retrieved from live RSS
                  headlines and cites its sources.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                  Suggested questions
                </p>
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => ask(s)}
                    className="w-full text-left text-xs text-neutral-700 dark:text-neutral-200 bg-[#F7F9FA] dark:bg-[#11161C] hover:bg-sky-50 dark:hover:bg-sky-950/40 border border-neutral-200 dark:border-neutral-800 hover:border-sky-400 dark:hover:border-sky-600 rounded-xl px-3.5 py-2.5 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            exchanges.map((ex) => (
              <div key={ex.id} className="space-y-3">
                {/* User bubble */}
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-sky-600 dark:bg-sky-500 text-white dark:text-neutral-950 font-medium px-3.5 py-2.5 text-xs sm:text-sm">
                    {ex.question}
                  </div>
                </div>

                {/* Assistant response */}
                <div className="rounded-2xl rounded-tl-sm bg-[#F7F9FA] dark:bg-[#11161C] border border-neutral-200 dark:border-neutral-800 p-4 space-y-3">
                  {ex.error ? (
                    <p className="text-xs text-rose-500">{ex.error}</p>
                  ) : ex.answer ? (
                    <div className="text-xs sm:text-sm text-neutral-700 dark:text-neutral-200 leading-relaxed whitespace-pre-wrap">
                      {ex.answer}
                      {ex.streaming && (
                        <span className="inline-block w-2 h-3.5 bg-sky-500 animate-pulse align-middle ml-1 rounded-sm" />
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-neutral-400">
                      <RefreshCw className="h-3.5 w-3.5 animate-spin text-sky-500" />
                      Searching live feeds &amp; generating answer…
                    </div>
                  )}

                  {/* Cited Sources */}
                  {ex.sources.length > 0 && (
                    <div className="pt-2.5 border-t border-neutral-200/80 dark:border-neutral-800 space-y-1.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                        Cited Live Sources ({ex.sources.length})
                      </p>
                      <div className="space-y-1.5">
                        {ex.sources.slice(0, 5).map((src) => (
                          <div
                            key={src.id}
                            className="flex items-start justify-between gap-2 text-[11px] bg-white dark:bg-[#0B0E11] rounded-lg px-2.5 py-1.5 border border-neutral-100 dark:border-neutral-800"
                          >
                            <div className="min-w-0 flex-1">
                              <a
                                href={src.url || "#"}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-medium text-neutral-700 dark:text-neutral-200 hover:text-sky-700 dark:hover:text-sky-400 line-clamp-1"
                              >
                                <span className="font-mono text-sky-600 dark:text-sky-400 mr-1">
                                  [{src.index}]
                                </span>
                                {src.title}
                              </a>
                              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span className="text-[10px] text-neutral-400">
                                  {src.source}
                                </span>
                                {src.stocks?.slice(0, 2).map((sym) => (
                                  <Badge
                                    key={sym}
                                    variant="outline"
                                    onClick={() => {
                                      onOpenChange(false);
                                      onSelectStock(sym);
                                    }}
                                    className="text-[9px] px-1 py-0 h-3.5 font-mono cursor-pointer hover:border-sky-500"
                                  >
                                    {sym}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                            {src.url && (
                              <a
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-neutral-400 hover:text-sky-600 shrink-0 mt-0.5"
                                aria-label="Open source article"
                              >
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Footer */}
        <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-[#F7F9FA] dark:bg-[#11161C]">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="flex items-center gap-2"
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about NSE stocks, earnings, or risks…"
              className="text-sm bg-white dark:bg-[#0B0E11] border-neutral-300 dark:border-neutral-700"
              disabled={isStreaming}
            />
            {isStreaming ? (
              <Button
                type="button"
                variant="destructive"
                size="icon"
                onClick={stop}
                aria-label="Stop response"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon"
                disabled={!input.trim()}
                className="bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-neutral-950 shrink-0"
                aria-label="Send question"
              >
                <Send className="h-4 w-4" />
              </Button>
            )}
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
