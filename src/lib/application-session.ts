const APPLICATION_SESSION_INVALIDATED = "application-session-invalidated";

export function invalidateApplicationSession(): void {
  window.dispatchEvent(new Event(APPLICATION_SESSION_INVALIDATED));
}

export function onApplicationSessionInvalidated(handler: () => void): () => void {
  window.addEventListener(APPLICATION_SESSION_INVALIDATED, handler);
  return () => window.removeEventListener(APPLICATION_SESSION_INVALIDATED, handler);
}
