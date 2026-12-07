export type HealthResponse = { status: "ok" };
export type ReadinessResponse = { status: "ready" };

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}
