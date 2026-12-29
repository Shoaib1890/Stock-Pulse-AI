import type { StockDetail } from "@/types/market";

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Generates a crisp 1200x630 branded PNG card for X, Reddit, WhatsApp, and Telegram sharing.
 */
export function downloadStockShareCard(detail: StockDetail) {
  const { quote, range, rangeChange, rangeChangePercent, history } = detail;
  const isUp = rangeChange >= 0;
  const accent = isUp ? "#10b981" : "#f43f5e";

  const width = 1200;
  const height = 630;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Deep Ocean-Obsidian Background Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#09111c");
  bgGrad.addColorStop(0.55, "#0d1724");
  bgGrad.addColorStop(1, "#070b12");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle Ocean Sky radial glow top-right
  const glow = ctx.createRadialGradient(width * 0.82, 90, 20, width * 0.82, 90, 420);
  glow.addColorStop(0, "rgba(14, 165, 233, 0.24)");
  glow.addColorStop(1, "rgba(14, 165, 233, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer card frame
  drawRoundedRect(ctx, 36, 36, width - 72, height - 72, 28);
  ctx.fillStyle = "rgba(15, 23, 36, 0.86)";
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.24)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top Header: Symbol + Sector Pill + Range Badge
  ctx.fillStyle = "#f8fafc";
  ctx.font = '800 48px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(quote.symbol, 84, 128);

  const symWidth = ctx.measureText(quote.symbol).width;
  drawRoundedRect(ctx, 84 + symWidth + 20, 88, 170, 38, 19);
  ctx.fillStyle = "rgba(14, 165, 233, 0.16)";
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.4)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#7dd3fc";
  ctx.font = '600 17px "JetBrains Mono", monospace';
  ctx.fillText(quote.sector.slice(0, 14), 84 + symWidth + 36, 113);

  // Company name
  ctx.fillStyle = "#94a3b8";
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${quote.name} · NSE`, 84, 168);

  // Top-right Live Price + Delta
  const priceText = `₹${quote.price.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
  ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff";
  ctx.font = '700 46px "JetBrains Mono", monospace';
  ctx.fillText(priceText, width - 84, 126);

  const deltaText = `${isUp ? "+" : ""}₹${rangeChange.toFixed(2)} (${
    isUp ? "+" : ""
  }${rangeChangePercent.toFixed(2)}%) · ${range.toUpperCase()}`;
  ctx.fillStyle = accent;
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(deltaText, width - 84, 166);
  ctx.textAlign = "left";

  // Chart Box
  const chartX = 84;
  const chartY = 206;
  const chartW = width - 168;
  const chartH = 246;
  drawRoundedRect(ctx, chartX, chartY, chartW, chartH, 20);
  ctx.fillStyle = "rgba(9, 13, 18, 0.72)";
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (history.length >= 2) {
    const prices = history.map((p) => p.price);
    const minP = Math.min(...prices);
    const maxP = Math.max(...prices);
    const span = maxP - minP || 1;
    const padX = 24;
    const padY = 28;
    const innerW = chartW - padX * 2;
    const innerH = chartH - padY * 2;

    const coords = history.map((pt, i) => ({
      x: chartX + padX + (i / (history.length - 1)) * innerW,
      y: chartY + padY + (1 - (pt.price - minP) / span) * innerH,
    }));

    // Gradient Area Fill
    ctx.beginPath();
    ctx.moveTo(coords[0].x, chartY + chartH - padY);
    coords.forEach((c) => ctx.lineTo(c.x, c.y));
    ctx.lineTo(coords[coords.length - 1].x, chartY + chartH - padY);
    ctx.closePath();
    const fillGrad = ctx.createLinearGradient(0, chartY, 0, chartY + chartH);
    fillGrad.addColorStop(0, isUp ? "rgba(16, 185, 129, 0.34)" : "rgba(244, 63, 94, 0.34)");
    fillGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = fillGrad;
    ctx.fill();

    // Stroke Line
    ctx.beginPath();
    coords.forEach((c, i) => {
      if (i === 0) ctx.moveTo(c.x, c.y);
      else ctx.lineTo(c.x, c.y);
    });
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.stroke();

    // End dot
    const last = coords[coords.length - 1];
    ctx.beginPath();
    ctx.arc(last.x, last.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  }

  // Bottom Stats + Brand Footer
  const footerY = 516;
  ctx.fillStyle = "#94a3b8";
  ctx.font = '500 17px "JetBrains Mono", monospace';
  const stats = [
    quote.dayHigh ? `High ₹${quote.dayHigh.toLocaleString("en-IN")}` : null,
    quote.dayLow ? `Low ₹${quote.dayLow.toLocaleString("en-IN")}` : null,
    quote.fiftyTwoWeekHigh && quote.fiftyTwoWeekLow
      ? `52W ₹${quote.fiftyTwoWeekLow.toLocaleString("en-IN")} – ₹${quote.fiftyTwoWeekHigh.toLocaleString("en-IN")}`
      : null,
  ]
    .filter(Boolean)
    .join("   ·   ");
  ctx.fillText(stats, 84, footerY);

  // Brand watermark
  ctx.fillStyle = "#38bdf8";
  ctx.font = '800 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText("StockPulse India", 84, 560);

  ctx.textAlign = "right";
  ctx.fillStyle = "#64748b";
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.fillText(
    `${window.location.host}/stock/${quote.symbol}`,
    width - 84,
    560
  );

  // Trigger download
  const link = document.createElement("a");
  link.download = `StockPulse-${quote.symbol}-${range}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
