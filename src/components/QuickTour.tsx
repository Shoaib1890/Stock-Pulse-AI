import { useEffect, useState, useCallback } from "react";
import { ArrowLeft, ArrowRight, Compass, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface TourStep {
  targetId: string;
  badge: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface QuickTourProps {
  open: boolean;
  onClose: () => void;
  steps: TourStep[];
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function QuickTour({ open, onClose, steps }: QuickTourProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);

  const step = steps[stepIdx];

  const updateRect = useCallback(() => {
    if (!open || !step) return;
    const el = document.getElementById(step.targetId);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    });
  }, [open, step]);

  useEffect(() => {
    if (!open) {
      setStepIdx(0);
      setRect(null);
      return;
    }
    const el = step ? document.getElementById(step.targetId) : null;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    const t1 = setTimeout(updateRect, 120);
    const t2 = setTimeout(updateRect, 450);

    window.addEventListener("scroll", updateRect, true);
    window.addEventListener("resize", updateRect);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("scroll", updateRect, true);
      window.removeEventListener("resize", updateRect);
    };
  }, [open, stepIdx, step, updateRect]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") {
        if (stepIdx < steps.length - 1) setStepIdx((s) => s + 1);
        else onClose();
      } else if (e.key === "ArrowLeft" && stepIdx > 0) {
        setStepIdx((s) => s - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, stepIdx, steps.length, onClose]);

  if (!open || !step) return null;

  const isLast = stepIdx === steps.length - 1;
  const pad = 8;

  // Position tooltip card cleanly below or above spotlight, always clamped inside viewport
  const cardWidth = Math.min(360, window.innerWidth - 32);
  let cardTop = window.innerHeight / 2 - 120;
  let cardLeft = (window.innerWidth - cardWidth) / 2;

  if (rect && window.innerWidth >= 640) {
    const spaceBelow = window.innerHeight - (rect.top + rect.height + pad);
    const preferBelow = spaceBelow >= 220;
    cardTop = preferBelow
      ? Math.min(rect.top + rect.height + pad + 14, window.innerHeight - 230)
      : Math.max(16, rect.top - pad - 220);
    cardLeft = Math.max(
      16,
      Math.min(
        rect.left + rect.width / 2 - cardWidth / 2,
        window.innerWidth - cardWidth - 16
      )
    );
  }

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="StockPulse Quick Tour"
    >
      {/* Dimmed backdrop — click anywhere outside to dismiss */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-neutral-950/55 backdrop-blur-[1.5px] transition-opacity"
      />

      {/* Highlight spotlight ring */}
      {rect && (
        <div
          className="fixed pointer-events-none rounded-2xl ring-2 ring-emerald-400 shadow-[0_0_0_9999px_rgba(9,12,16,0.45)] transition-all duration-300"
          style={{
            top: Math.max(0, rect.top - pad),
            left: Math.max(0, rect.left - pad),
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
          }}
        />
      )}

      {/* Floating Tour Card */}
      <div
        className="fixed z-10 rounded-2xl bg-white dark:bg-[#11161C] border border-sky-200/90 dark:border-neutral-700 shadow-2xl p-5 space-y-3.5 transition-all duration-300"
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardWidth,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-full">
            <Compass className="h-3 w-3" />
            {step.badge} · {stepIdx + 1}/{steps.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 p-1 rounded-lg"
            aria-label="Close tour"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div>
          <h3 className="font-bold text-neutral-950 dark:text-white text-sm sm:text-base">
            {step.title}
          </h3>
          <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed mt-1.5">
            {step.description}
          </p>
        </div>

        {step.actionLabel && step.onAction && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              onClose();
              step.onAction?.();
            }}
            className="w-full h-8 text-xs border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/60"
          >
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />
            {step.actionLabel}
          </Button>
        )}

        {/* Progress + Controls */}
        <div className="flex items-center justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center gap-1.5">
            {steps.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStepIdx(i)}
                aria-label={`Go to step ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === stepIdx
                    ? "w-5 bg-emerald-600 dark:bg-emerald-400"
                    : "w-1.5 bg-neutral-300 dark:bg-neutral-700 hover:bg-neutral-400"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {stepIdx > 0 ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setStepIdx((s) => s - 1)}
                className="h-8 px-2.5 text-xs"
              >
                <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                Back
              </Button>
            ) : (
              <Button
                size="sm"
                variant="ghost"
                onClick={onClose}
                className="h-8 px-2.5 text-xs text-neutral-400"
              >
                Skip
              </Button>
            )}

            <Button
              size="sm"
              onClick={() => {
                if (isLast) onClose();
                else setStepIdx((s) => s + 1);
              }}
              className="h-8 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
            >
              {isLast ? "Done" : "Next"}
              {!isLast && <ArrowRight className="h-3.5 w-3.5 ml-1" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
