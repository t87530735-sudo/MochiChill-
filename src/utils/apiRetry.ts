export async function fetchWithTransientRetry(
  input: RequestInfo | URL,
  init?: RequestInit,
  maxRetries = 1,
): Promise<Response> {
  let attempt = 0;
  while (true) {
    const res = await fetch(input, init);
    if ((res.status === 503 || res.status === 429) && attempt < maxRetries) {
      attempt++;
      await new Promise((r) => setTimeout(r, 1200 * attempt));
      continue;
    }
    return res;
  }
}
