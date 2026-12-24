const LIVE_TELEMETRY_ENDPOINT =
  import.meta.env.VITE_GITHUB_TELEMETRY_URL ||
  'https://nomadsland-telemetry.vercel.app/api/github';

const TIMEOUT_MS = 6500;
let sessionPromise = null;

async function fetchJsonWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !Array.isArray(data.repos)) return null;
    return data;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches live GitHub telemetry (repos, public/private counts, latest commits,
 * and 5-year contribution graph) from the token-protected serverless proxy,
 * falling back cleanly to the static `/github.json` snapshot if unreachable.
 */
export function fetchLiveGithubData({ forceFresh = false } = {}) {
  if (sessionPromise && !forceFresh) {
    return sessionPromise;
  }

  const run = (async () => {
    const live = await fetchJsonWithTimeout(LIVE_TELEMETRY_ENDPOINT, TIMEOUT_MS);
    if (live) return live;
    return fetchJsonWithTimeout(`/github.json?t=${Date.now()}`, 5000);
  })();

  sessionPromise = run.then((data) => {
    // Allow future retries if both live and fallback returned null
    if (!data) sessionPromise = null;
    return data;
  });

  return sessionPromise;
}
