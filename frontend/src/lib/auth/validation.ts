const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{12,128}$/;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function isValidEmail(value: string): boolean {
  return emailPattern.test(normalizeEmail(value));
}

export function isValidNewPassword(value: string): boolean {
  return passwordPattern.test(value);
}

export function safeNextPath(value: string | null | undefined, fallback = "/app"): string {
  if (!value || !value.startsWith("/")) return fallback;
  try {
    const destination = new URL(value, "https://cip.invalid");
    if (destination.origin !== "https://cip.invalid") return fallback;
    if (destination.pathname !== "/app" && !destination.pathname.startsWith("/app/")) {
      return fallback;
    }
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return fallback;
  }
}

export function authCallbackNextPath(value: string | null | undefined): string {
  if (value === "/reset-password") return value;
  return safeNextPath(value);
}
