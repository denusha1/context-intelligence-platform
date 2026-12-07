import { apiRequest } from "./client";
import type { HealthResponse, ReadinessResponse } from "./types";

export const getHealth = () => apiRequest<HealthResponse>("/health");
export const getReadiness = () => apiRequest<ReadinessResponse>("/ready");
