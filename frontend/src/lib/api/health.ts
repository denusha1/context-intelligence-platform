import type { HealthResponse, ReadinessResponse } from "./types";

const publicApiBase = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000/api/v1";

const publicHealthRequest = async <T>(path: string): Promise<T> => {
  const response = await fetch(`${publicApiBase}${path}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`The API request failed (${response.status}).`);
  return (await response.json()) as T;
};

export const getHealth = () => publicHealthRequest<HealthResponse>("/health");
export const getReadiness = () => publicHealthRequest<ReadinessResponse>("/ready");
