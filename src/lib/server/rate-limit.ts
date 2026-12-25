/**
 * In-memory sliding-window rate limiter, keyed by any string (e.g. a user id).
 *
 * The counts live in this server process: each instance (and each serverless cold start) keeps its
 * own. That caps bursts from one user, not a hard total across a deployment.
 */
export function createRateLimiter(limit: number, windowMs: number) {
	const hits = new Map<string, number[]>();

	return {
		/** Records a hit for `key` and returns false when it is over the limit. */
		allow(key: string): boolean {
			const now = Date.now();
			const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
			if (recent.length >= limit) {
				hits.set(key, recent);
				return false;
			}
			recent.push(now);
			hits.set(key, recent);
			// Drop keys whose hits have all expired, so the map doesn't grow forever.
			if (hits.size > 1000) {
				for (const [k, ts] of hits) if (ts.every((t) => now - t >= windowMs)) hits.delete(k);
			}
			return true;
		}
	};
}
