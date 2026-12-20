const PREFIX = "midora:agent:";

// Per-browser "already seen" markers for tours and tips; storage can be blocked, so fail open (show again).
export function readFlag(key: string): boolean {
  try {
    return window.localStorage.getItem(PREFIX + key) === "1";
  } catch {
    return false;
  }
}

export function writeFlag(key: string): void {
  try {
    window.localStorage.setItem(PREFIX + key, "1");
  } catch {
    /* storage blocked: the tip just shows again next time */
  }
}
