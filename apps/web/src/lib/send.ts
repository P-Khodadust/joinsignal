export type Method = "POST" | "PUT" | "PATCH" | "DELETE";
export type Result<T> = { data: T; error?: undefined } | { error: string };

/** Changes something through the API, from the browser. */
export async function send<T>(method: Method, path: string, body?: unknown): Promise<Result<T>> {
  try {
    const response = await fetch(path, {
      method,
      headers: body === undefined ? undefined : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    const data = text ? JSON.parse(text) : undefined;
    if (response.ok) return { data };
    // The sign-in routes call it "message".
    return { error: data?.error ?? data?.message ?? "Something went wrong. Try again" };
  } catch {
    return { error: "JoinSignal can't be reached. Check your connection and try again" };
  }
}
