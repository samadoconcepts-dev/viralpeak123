export interface ServiceLike {
  id: string;
  name: string;
  platform: string;
  price: number;
  min_order: number;
  max_order: number;
  description?: string;
  category?: string;
}

export interface RecommendationLike {
  service: string;
  quantity: number;
}

export interface MatchResult<S extends ServiceLike> {
  service: S | null;
  score: number;
  quantity: number;
}

/**
 * Fuzzy-match an AI recommendation to the closest service in the list and
 * clamp the recommended quantity into the matched service's allowed range.
 *
 * Scoring: exact-name match (100), substring overlap (40), shared tokens (5
 * each), category hit (10). Restricts pool to services on the detected
 * platform when provided and the platform actually has services.
 */
export function matchRecommendedService<S extends ServiceLike>(
  rec: RecommendationLike,
  services: S[],
  platform?: string,
): MatchResult<S> {
  const recName = (rec.service || "").toLowerCase().trim();
  const recTokens = recName.split(/[^a-z0-9]+/).filter((t) => t.length > 2);

  const pool = platform ? services.filter((s) => s.platform === platform) : [];
  const candidates = pool.length ? pool : services;

  let best: { svc: S; score: number } | null = null;
  for (const s of candidates) {
    const name = (s.name || "").toLowerCase();
    let score = 0;
    if (name && name === recName) score += 100;
    if (name && recName && (name.includes(recName) || recName.includes(name))) score += 40;
    for (const t of recTokens) if (name.includes(t)) score += 5;
    if (s.category && recTokens.some((t) => s.category!.toLowerCase().includes(t))) score += 10;
    if (!best || score > best.score) best = { svc: s, score };
  }

  if (best && best.score > 0) {
    const clamped = Math.min(
      Math.max(rec.quantity, best.svc.min_order),
      best.svc.max_order,
    );
    return { service: best.svc, score: best.score, quantity: clamped };
  }
  return { service: null, score: 0, quantity: rec.quantity };
}
