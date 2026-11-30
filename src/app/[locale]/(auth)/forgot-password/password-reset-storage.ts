export type SavedResetRequest = { email: string; resendAt: number; sent: boolean };

const storageKey = "stolos-password-reset-request";
const changeEvent = "stolos-password-reset-request-change";

export function getResetRequestSnapshot() {
  return sessionStorage.getItem(storageKey);
}

export function subscribeToResetRequest(callback: () => void) {
  window.addEventListener(changeEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(changeEvent, callback);
    window.removeEventListener("storage", callback);
  };
}

export function readResetRequest(saved: string | null): SavedResetRequest | null {
  if (!saved) return null;
  try {
    const value: unknown = JSON.parse(saved);
    if (typeof value === "object" && value !== null &&
      "email" in value && typeof value.email === "string" &&
      "resendAt" in value && typeof value.resendAt === "number" && Number.isFinite(value.resendAt) &&
      "sent" in value && typeof value.sent === "boolean") {
      return { email: value.email, resendAt: value.resendAt, sent: value.sent };
    }
    console.error("Invalid saved password reset request");
  } catch (error) {
    console.error("Unable to read saved password reset request", error);
  }
  return null;
}

export function saveResetRequest(request: SavedResetRequest | null) {
  if (request) sessionStorage.setItem(storageKey, JSON.stringify(request));
  else sessionStorage.removeItem(storageKey);
  window.dispatchEvent(new Event(changeEvent));
}

export function clearResetConfirmation() {
  const request = readResetRequest(getResetRequestSnapshot());
  if (request) saveResetRequest({ ...request, email: "", sent: false });
}
