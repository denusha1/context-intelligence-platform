import { ApiError } from "./types";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError("The API could not be reached. Check your connection and try again.", 0);
  }

  if (!response.ok) {
    throw new ApiError(`The API request failed (${response.status}).`, response.status);
  }
  return (await response.json()) as T;
}
