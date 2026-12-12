import { DiscoveredProduct } from "./types";
import { runProductDiscovery, DiscoveryResult } from "./discovery";
import { validateSafeRedirectUrl } from "./url-safety";

export interface RawFeedRow {
  externalId?: string;
  id?: string;
  sku?: string;
  asin?: string;
  title?: string;
  name?: string;
  description?: string;
  currentPrice?: number | string;
  price?: number | string;
  originalPrice?: number | string;
  mrp?: number | string;
  affiliateUrl?: string;
  url?: string;
  link?: string;
  imageUrl?: string;
  image?: string;
  rating?: number | string;
  inStock?: boolean | string;
  brand?: string;
  categorySlug?: string;
  category?: string;
}

function parseBoolean(val: boolean | string | undefined): boolean {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const clean = val.trim().toLowerCase();
    return clean !== "false" && clean !== "0" && clean !== "out_of_stock";
  }
  return true;
}

function parseNumber(val: number | string | undefined): number {
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    const cleaned = val.replace(/[₹,\s]/g, "");
    return Number(cleaned);
  }
  return NaN;
}

/**
 * Parses CSV text (header row + comma-separated rows, supporting basic quoted fields).
 */
export function parseCsvFeed(csvText: string): RawFeedRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitLine = (line: string): string[] => {
    const cols: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        cols.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    cols.push(current.trim());
    return cols;
  };

  const headers = splitLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = splitLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] ?? "";
    });
    return row as RawFeedRow;
  });
}

/**
 * Normalizes raw merchant feed entries into verified DiscoveredProduct candidates.
 */
export function normalizeFeedRows(
  rows: RawFeedRow[],
  provider: "AMAZON" | "FLIPKART" | "MANUAL" = "MANUAL",
): DiscoveredProduct[] {
  const normalized: DiscoveredProduct[] = [];

  for (const row of rows) {
    const externalId = (
      row.externalId ||
      row.asin ||
      row.sku ||
      row.id ||
      ""
    ).trim();
    const title = (row.title || row.name || "").trim();
    const currentPrice = parseNumber(row.currentPrice ?? row.price);
    const rawOrig = parseNumber(row.originalPrice ?? row.mrp);
    const originalPrice =
      Number.isFinite(rawOrig) && rawOrig >= currentPrice
        ? rawOrig
        : currentPrice;
    const rawUrl = (row.affiliateUrl || row.url || row.link || "").trim();
    const safeUrl = validateSafeRedirectUrl(rawUrl);

    if (
      !externalId ||
      !title ||
      !Number.isFinite(currentPrice) ||
      currentPrice <= 0 ||
      !safeUrl
    ) {
      continue;
    }

    const discount =
      originalPrice > currentPrice
        ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
        : 0;
    const ratingVal = parseNumber(row.rating);

    normalized.push({
      externalId,
      provider,
      title,
      description: row.description?.trim(),
      currentPrice,
      originalPrice,
      discount,
      affiliateUrl: safeUrl.toString(),
      canonicalUrl: safeUrl.origin + safeUrl.pathname,
      imageUrl: (row.imageUrl || row.image || "").trim(),
      rating: Number.isFinite(ratingVal)
        ? Math.min(5, Math.max(0, ratingVal))
        : 0,
      inStock: parseBoolean(row.inStock),
      brand: row.brand?.trim(),
      categorySlug: (row.categorySlug || row.category)?.trim().toLowerCase(),
      isVerified: true,
    });
  }

  return normalized;
}

export async function importMerchantFeed(options: {
  rows: RawFeedRow[];
  providerId?: "AMAZON" | "FLIPKART";
  categorySlug?: string;
  dryRun?: boolean;
  autoPublish?: boolean;
}): Promise<DiscoveryResult> {
  const candidates = normalizeFeedRows(
    options.rows,
    options.providerId || "AMAZON",
  );
  return runProductDiscovery({
    providerId: options.providerId || "AMAZON",
    categorySlug: options.categorySlug,
    batchSize: Math.min(Math.max(candidates.length, 1), 50),
    dryRun: options.dryRun,
    autoPublish: options.autoPublish,
    importedProducts: candidates,
  });
}
