// Curated NSE equity catalog with official names, sectors, Yahoo Finance symbols,
// and pre-compiled regexes for accurate financial news ticker tagging.

const NSE_STOCKS = [
  // Banking & Financial Services
  { symbol: "HDFCBANK", yahooSymbol: "HDFCBANK.NS", name: "HDFC Bank Ltd", sector: "Banking", keywords: ["hdfc bank ltd", "hdfc bank", "hdfc"] },
  { symbol: "ICICIBANK", yahooSymbol: "ICICIBANK.NS", name: "ICICI Bank Ltd", sector: "Banking", keywords: ["icici bank", "icici"] },
  { symbol: "SBIN", yahooSymbol: "SBIN.NS", name: "State Bank of India", sector: "Banking", keywords: ["state bank of india", "sbi"] },
  { symbol: "AXISBANK", yahooSymbol: "AXISBANK.NS", name: "Axis Bank Ltd", sector: "Banking", keywords: ["axis bank"] },
  { symbol: "KOTAKBANK", yahooSymbol: "KOTAKBANK.NS", name: "Kotak Mahindra Bank Ltd", sector: "Banking", keywords: ["kotak mahindra bank", "kotak bank", "kotak"] },
  { symbol: "INDUSINDBK", yahooSymbol: "INDUSINDBK.NS", name: "IndusInd Bank Ltd", sector: "Banking", keywords: ["indusind bank", "indusind"] },
  { symbol: "IDFCFIRSTB", yahooSymbol: "IDFCFIRSTB.NS", name: "IDFC First Bank Ltd", sector: "Banking", keywords: ["idfc first bank", "idfc first"] },
  { symbol: "BAJFINANCE", yahooSymbol: "BAJFINANCE.NS", name: "Bajaj Finance Ltd", sector: "Financials", keywords: ["bajaj finance"] },
  { symbol: "BAJAJFINSV", yahooSymbol: "BAJAJFINSV.NS", name: "Bajaj Finserv Ltd", sector: "Financials", keywords: ["bajaj finserv"] },
  { symbol: "JIOFIN", yahooSymbol: "JIOFIN.NS", name: "Jio Financial Services Ltd", sector: "Financials", keywords: ["jio financial", "jiofin"] },
  { symbol: "SBILIFE", yahooSymbol: "SBILIFE.NS", name: "SBI Life Insurance Co Ltd", sector: "Financials", keywords: ["sbi life"] },
  { symbol: "HDFCLIFE", yahooSymbol: "HDFCLIFE.NS", name: "HDFC Life Insurance Co Ltd", sector: "Financials", keywords: ["hdfc life"] },

  // IT Services
  { symbol: "TCS", yahooSymbol: "TCS.NS", name: "Tata Consultancy Services Ltd", sector: "IT Services", keywords: ["tata consultancy services", "tata consultancy", "tcs"] },
  { symbol: "INFY", yahooSymbol: "INFY.NS", name: "Infosys Ltd", sector: "IT Services", keywords: ["infosys", "infy"] },
  { symbol: "HCLTECH", yahooSymbol: "HCLTECH.NS", name: "HCL Technologies Ltd", sector: "IT Services", keywords: ["hcl technologies", "hcl tech", "hcltech"] },
  { symbol: "WIPRO", yahooSymbol: "WIPRO.NS", name: "Wipro Ltd", sector: "IT Services", keywords: ["wipro"] },
  { symbol: "TECHM", yahooSymbol: "TECHM.NS", name: "Tech Mahindra Ltd", sector: "IT Services", keywords: ["tech mahindra"] },
  { symbol: "LTIM", yahooSymbol: "LTIM.NS", name: "LTIMindtree Ltd", sector: "IT Services", keywords: ["lti mindtree", "ltimindtree"] },

  // Energy, Oil, Gas & Conglomerates
  { symbol: "RELIANCE", yahooSymbol: "RELIANCE.NS", name: "Reliance Industries Ltd", sector: "Energy & Telecom", keywords: ["reliance industries", "reliance", "jio", "ril"] },
  { symbol: "ONGC", yahooSymbol: "ONGC.NS", name: "Oil & Natural Gas Corp Ltd", sector: "Energy", keywords: ["oil and natural gas", "ongc"] },
  { symbol: "NTPC", yahooSymbol: "NTPC.NS", name: "NTPC Ltd", sector: "Power", keywords: ["ntpc"] },
  { symbol: "POWERGRID", yahooSymbol: "POWERGRID.NS", name: "Power Grid Corp of India Ltd", sector: "Power", keywords: ["power grid", "powergrid"] },
  { symbol: "COALINDIA", yahooSymbol: "COALINDIA.NS", name: "Coal India Ltd", sector: "Mining", keywords: ["coal india"] },
  { symbol: "BPCL", yahooSymbol: "BPCL.NS", name: "Bharat Petroleum Corp Ltd", sector: "Energy", keywords: ["bharat petroleum", "bpcl"] },
  { symbol: "ADANIENT", yahooSymbol: "ADANIENT.NS", name: "Adani Enterprises Ltd", sector: "Conglomerate", keywords: ["adani enterprises", "adani group"] },
  { symbol: "ADANIPORTS", yahooSymbol: "ADANIPORTS.NS", name: "Adani Ports & SEZ Ltd", sector: "Infrastructure", keywords: ["adani ports"] },
  { symbol: "ADANIGREEN", yahooSymbol: "ADANIGREEN.NS", name: "Adani Green Energy Ltd", sector: "Power", keywords: ["adani green energy", "adani green"] },
  { symbol: "TATAPOWER", yahooSymbol: "TATAPOWER.NS", name: "Tata Power Co Ltd", sector: "Power", keywords: ["tata power"] },

  // Automobile
  { symbol: "TATAMOTORS", yahooSymbol: "TATAMOTORS.NS", name: "Tata Motors Ltd", sector: "Automobile", keywords: ["tata motors"] },
  { symbol: "M&M", yahooSymbol: "M&M.NS", name: "Mahindra & Mahindra Ltd", sector: "Automobile", keywords: ["mahindra & mahindra", "mahindra and mahindra", "m&m", "mahindra"] },
  { symbol: "MARUTI", yahooSymbol: "MARUTI.NS", name: "Maruti Suzuki India Ltd", sector: "Automobile", keywords: ["maruti suzuki", "maruti"] },
  { symbol: "BAJAJ-AUTO", yahooSymbol: "BAJAJ-AUTO.NS", name: "Bajaj Auto Ltd", sector: "Automobile", keywords: ["bajaj auto"] },
  { symbol: "EICHERMOT", yahooSymbol: "EICHERMOT.NS", name: "Eicher Motors Ltd", sector: "Automobile", keywords: ["eicher motors", "royal enfield"] },
  { symbol: "HEROMOTOCO", yahooSymbol: "HEROMOTOCO.NS", name: "Hero MotoCorp Ltd", sector: "Automobile", keywords: ["hero motocorp"] },
  { symbol: "TVSMOTOR", yahooSymbol: "TVSMOTOR.NS", name: "TVS Motor Company Ltd", sector: "Automobile", keywords: ["tvs motor"] },

  // FMCG & Consumer
  { symbol: "ITC", yahooSymbol: "ITC.NS", name: "ITC Ltd", sector: "FMCG", keywords: ["itc ltd", "itc"] },
  { symbol: "HINDUNILVR", yahooSymbol: "HINDUNILVR.NS", name: "Hindustan Unilever Ltd", sector: "FMCG", keywords: ["hindustan unilever", "hul"] },
  { symbol: "NESTLEIND", yahooSymbol: "NESTLEIND.NS", name: "Nestle India Ltd", sector: "FMCG", keywords: ["nestle india"] },
  { symbol: "BRITANNIA", yahooSymbol: "BRITANNIA.NS", name: "Britannia Industries Ltd", sector: "FMCG", keywords: ["britannia"] },
  { symbol: "TATACONSUM", yahooSymbol: "TATACONSUM.NS", name: "Tata Consumer Products Ltd", sector: "FMCG", keywords: ["tata consumer"] },
  { symbol: "ASIANPAINT", yahooSymbol: "ASIANPAINT.NS", name: "Asian Paints Ltd", sector: "Consumer", keywords: ["asian paints"] },
  { symbol: "TITAN", yahooSymbol: "TITAN.NS", name: "Titan Company Ltd", sector: "Consumer", keywords: ["titan company", "tanishq", "titan"] },
  { symbol: "DMART", yahooSymbol: "DMART.NS", name: "Avenue Supermarts Ltd", sector: "Retail", keywords: ["avenue supermarts", "avenue supermarkets", "dmart", "d-mart"] },
  { symbol: "TRENT", yahooSymbol: "TRENT.NS", name: "Trent Ltd", sector: "Retail", keywords: ["trent ltd", "zudio", "westside"] },
  { symbol: "COLPAL", yahooSymbol: "COLPAL.NS", name: "Colgate-Palmolive (India) Ltd", sector: "FMCG", keywords: ["colgate"] },

  // Pharma & Healthcare
  { symbol: "SUNPHARMA", yahooSymbol: "SUNPHARMA.NS", name: "Sun Pharmaceutical Inds Ltd", sector: "Pharma", keywords: ["sun pharmaceutical", "sun pharma"] },
  { symbol: "CIPLA", yahooSymbol: "CIPLA.NS", name: "Cipla Ltd", sector: "Pharma", keywords: ["cipla"] },
  { symbol: "DRREDDY", yahooSymbol: "DRREDDY.NS", name: "Dr. Reddy's Laboratories Ltd", sector: "Pharma", keywords: ["dr reddy", "dr. reddy"] },
  { symbol: "DIVISLAB", yahooSymbol: "DIVISLAB.NS", name: "Divi's Laboratories Ltd", sector: "Pharma", keywords: ["divi's lab", "divis lab"] },
  { symbol: "APOLLOHOSP", yahooSymbol: "APOLLOHOSP.NS", name: "Apollo Hospitals Enterprise", sector: "Healthcare", keywords: ["apollo hospitals"] },
  { symbol: "BIOCON", yahooSymbol: "BIOCON.NS", name: "Biocon Ltd", sector: "Pharma", keywords: ["biocon"] },
  { symbol: "LUPIN", yahooSymbol: "LUPIN.NS", name: "Lupin Ltd", sector: "Pharma", keywords: ["lupin"] },

  // Metals, Cement & Infra
  { symbol: "LT", yahooSymbol: "LT.NS", name: "Larsen & Toubro Ltd", sector: "Infrastructure", keywords: ["larsen and toubro", "larsen & toubro", "l&t"] },
  { symbol: "ULTRACEMCO", yahooSymbol: "ULTRACEMCO.NS", name: "UltraTech Cement Ltd", sector: "Cement", keywords: ["ultratech cement", "ultratech"] },
  { symbol: "TATASTEEL", yahooSymbol: "TATASTEEL.NS", name: "Tata Steel Ltd", sector: "Metals", keywords: ["tata steel"] },
  { symbol: "JSWSTEEL", yahooSymbol: "JSWSTEEL.NS", name: "JSW Steel Ltd", sector: "Metals", keywords: ["jsw steel"] },
  { symbol: "HINDALCO", yahooSymbol: "HINDALCO.NS", name: "Hindalco Industries Ltd", sector: "Metals", keywords: ["hindalco"] },
  { symbol: "DLF", yahooSymbol: "DLF.NS", name: "DLF Ltd", sector: "Real Estate", keywords: ["dlf"] },
  { symbol: "HAL", yahooSymbol: "HAL.NS", name: "Hindustan Aeronautics Ltd", sector: "Defence", keywords: ["hindustan aeronautics", "hal"] },
  { symbol: "BEL", yahooSymbol: "BEL.NS", name: "Bharat Electronics Ltd", sector: "Defence", keywords: ["bharat electronics"] },

  // Telecom, New-Age Tech & Travel
  { symbol: "BHARTIARTL", yahooSymbol: "BHARTIARTL.NS", name: "Bharti Airtel Ltd", sector: "Telecom", keywords: ["bharti airtel", "airtel"] },
  { symbol: "INDIGO", yahooSymbol: "INDIGO.NS", name: "InterGlobe Aviation Ltd", sector: "Aviation", keywords: ["interglobe aviation", "indigo"] },
  { symbol: "IRCTC", yahooSymbol: "IRCTC.NS", name: "Indian Railway Catering & Tourism", sector: "Travel", keywords: ["irctc"] },
  { symbol: "ETERNAL", yahooSymbol: "ETERNAL.NS", name: "Eternal Ltd (Zomato)", sector: "Consumer Tech", keywords: ["zomato", "blinkit", "eternal ltd"] },
  { symbol: "PAYTM", yahooSymbol: "PAYTM.NS", name: "One 97 Communications (Paytm)", sector: "Fintech", keywords: ["paytm", "one97"] },
  { symbol: "SWIGGY", yahooSymbol: "SWIGGY.NS", name: "Swiggy Ltd", sector: "Consumer Tech", keywords: ["swiggy", "instamart"] },
];

// Symbol aliases for backwards compatibility (e.g. L&T -> LT, BAJAJ_AUTO -> BAJAJ-AUTO, ZOMATO -> ETERNAL)
const SYMBOL_ALIASES = {
  "L&T": "LT",
  "BAJAJ_AUTO": "BAJAJ-AUTO",
  "ZOMATO": "ETERNAL",
};

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compileKeywordRegex(kw) {
  const escaped = escapeRegex(kw);
  // Use lookarounds instead of \b so tokens with & or . (like "l&t", "m&m", "dr. reddy") match accurately
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "i");
}

const stockBySymbol = new Map();
const compiledMatchers = [];

for (const entry of NSE_STOCKS) {
  stockBySymbol.set(entry.symbol, entry);
  const sortedKeywords = [...entry.keywords].sort((a, b) => b.length - a.length);
  compiledMatchers.push({
    symbol: entry.symbol,
    patterns: sortedKeywords.map(compileKeywordRegex),
  });
}

function normalizeSymbol(raw = "") {
  const cleaned = String(raw).trim().toUpperCase().replace(/\.NS$/i, "");
  return SYMBOL_ALIASES[cleaned] || cleaned;
}

function getCatalogEntry(symbol) {
  return stockBySymbol.get(normalizeSymbol(symbol)) || null;
}

function resolveYahooSymbol(symbol) {
  const norm = normalizeSymbol(symbol);
  const entry = stockBySymbol.get(norm);
  return entry ? entry.yahooSymbol : `${norm}.NS`;
}

function detectStocks(text = "") {
  if (!text) return [];
  const matched = [];
  for (const { symbol, patterns } of compiledMatchers) {
    for (const pattern of patterns) {
      if (pattern.test(text)) {
        matched.push(symbol);
        break;
      }
    }
  }
  return matched;
}

function getKeywordsForSymbol(symbol) {
  const norm = normalizeSymbol(symbol);
  const entry = stockBySymbol.get(norm);
  if (entry) return entry.keywords;
  return [norm.toLowerCase()];
}

function searchCatalog(query = "", limit = 10) {
  const q = String(query).trim().toLowerCase();
  if (!q) {
    return NSE_STOCKS.slice(0, limit).map(({ symbol, name, sector }) => ({
      symbol,
      name,
      sector,
    }));
  }

  const scored = [];
  for (const s of NSE_STOCKS) {
    const symLower = s.symbol.toLowerCase();
    const nameLower = s.name.toLowerCase();
    const sectorLower = s.sector.toLowerCase();

    let score = 0;
    if (symLower === q) score = 100;
    else if (symLower.startsWith(q)) score = 80;
    else if (nameLower.startsWith(q)) score = 70;
    else if (symLower.includes(q)) score = 60;
    else if (nameLower.includes(q)) score = 50;
    else if (s.keywords.some((k) => k.includes(q))) score = 45;
    else if (sectorLower.includes(q)) score = 30;

    if (score > 0) {
      scored.push({ symbol: s.symbol, name: s.name, sector: s.sector, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score || a.symbol.localeCompare(b.symbol))
    .slice(0, limit)
    .map(({ symbol, name, sector }) => ({ symbol, name, sector }));
}

module.exports = {
  NSE_STOCKS,
  normalizeSymbol,
  getCatalogEntry,
  resolveYahooSymbol,
  detectStocks,
  getKeywordsForSymbol,
  searchCatalog,
  compileKeywordRegex,
};
