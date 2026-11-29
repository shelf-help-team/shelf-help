/**
 * An error from Gemini or Spoonacular, already worded so it is safe to show to users.
 * Use 500 (failed) or 503 (busy / timed out, try again). Never 502 or 504: Cloudflare
 * replaces those with its own HTML page, so the app would lose the message.
 */
export class UpstreamError extends Error {
  constructor(
    message: string,
    public status: number = 500,
  ) {
    super(message);
  }
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  ms: number,
): Promise<Response> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctl.signal });
  } finally {
    clearTimeout(timer);
  }
}
