export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8001"
).replace(/\/$/, "");

export async function apiGet<T>(
  path: string,
  signal?: AbortSignal
): Promise<T> {
  const response = await fetch(
    `${API_URL}${path}`,
    {
      cache: "no-store",
      signal,
    }
  );

  if (!response.ok) {
    throw new Error(
      `API request failed: ${response.status}`
    );
  }

  return response.json() as Promise<T>;
}
