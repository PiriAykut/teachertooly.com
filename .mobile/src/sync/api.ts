// Every call is a POST answered with { status, message, data }; fails with { error }.
// A connection that never answers would stall syncing, so each call is given up after `limit` ms.
export function createApi(base: string, request: typeof fetch = fetch, limit = 20000, token: () => string | undefined = () => undefined, agent?: string, ended?: () => void) {
  return async <T>(path: string, body: Record<string, unknown>): Promise<T> => {
    let response: Response;
    let answer: any;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), limit);
    try {
      response = await request(`${base.replace(/\/+$/, "")}/api${path}`, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json", ...(agent ? { "User-Agent": agent } : {}), ...(token() ? { Authorization: `Bearer ${token()}` } : {}) },
        body: JSON.stringify(body),
        signal: abort.signal,
      });
      answer = await response.json().catch((error) => {
        if (abort.signal.aborted) throw error;
        return {};
      });
    } catch {
      throw { error: "offline" };
    } finally {
      clearTimeout(timer);
    }
    // The session was ended from another device.
    if (answer.relogin && token()) ended?.();
    if (response.status === 429) throw { error: "too_many" };
    if (!response.ok || !answer.status) throw { error: answer.message || "failed" };
    return answer.data as T;
  };
}
