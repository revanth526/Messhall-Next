export interface SafeJsonResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
}

/**
 * Safely fetches a JSON endpoint, guarding against network errors,
 * empty response bodies, and malformed/non-JSON payloads.
 */
export async function safeFetchJson<T = Record<string, unknown>>(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<SafeJsonResult<T>> {
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: "Network error. Check your connection and try again.",
    };
  }

  let rawText = "";
  try {
    rawText = await response.text();
  } catch {
    return {
      ok: false,
      status: response.status,
      data: null,
      error: "Unable to read server response.",
    };
  }

  if (!rawText.trim()) {
    return {
      ok: response.ok,
      status: response.status,
      data: null,
      error: response.ok
        ? null
        : `Server returned an empty response (${response.status}).`,
    };
  }

  let parsed: T & { error?: string };
  try {
    parsed = JSON.parse(rawText) as T & { error?: string };
  } catch {
    return {
      ok: false,
      status: response.status,
      data: null,
      error: response.ok
        ? "Received an unexpected non-JSON response from server."
        : `Request failed (${response.status}).`,
    };
  }

  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      data: parsed,
      error:
        typeof parsed?.error === "string" && parsed.error.trim()
          ? parsed.error
          : `Request failed (${response.status}).`,
    };
  }

  return {
    ok: true,
    status: response.status,
    data: parsed,
    error: null,
  };
}

/**
 * Safely reads and parses JSON from an incoming Next.js Request.
 */
export async function safeReadRequestJson<T = unknown>(
  request: Request
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const raw = await request.text();
    if (!raw.trim()) {
      return { ok: false, error: "Request body is empty" };
    }
    const parsed = JSON.parse(raw) as T;
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, error: "Invalid JSON request body" };
  }
}
