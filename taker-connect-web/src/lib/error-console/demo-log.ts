/**
 * Demo-only error console recorder for M4. Mirrors the mobile app's
 * ErrorConsoleRecorder (append-only rolling log, timestamped entries, clear,
 * read) but persisted to localStorage. A one-time seed writes realistic demo
 * entries so the console has content to browse. Real runtime browser errors
 * are appended by the ErrorConsoleRecorder component (error + unhandledrejection).
 */
const KEY = "pc_error_console";
const SEED_KEY = "pc_error_console_seeded";
export const EMPTY_LOG_SENTINEL = "(empty log)";
const MAX_BYTES = 200_000;
const KEEP_BYTES = 160_000;

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

function tsAt(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
}

function ts(): string {
  return tsAt(new Date());
}

function tsAgo(minutes: number): string {
  return tsAt(new Date(Date.now() - minutes * 60_000));
}

function line(level: string, tag: string, message: string, when?: string): string {
  return `${when ?? ts()} ${level}/${tag}: ${message}`;
}

function load(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function save(text: string) {
  if (typeof window === "undefined") return;
  try {
    if (text.length > MAX_BYTES) text = text.slice(text.length - KEEP_BYTES);
    window.localStorage.setItem(KEY, text);
  } catch {
    // ignore storage failures
  }
}

export function appendErrorLogEntry(level: string, tag: string, message: string) {
  save(load() + line(level, tag, message) + "\n");
}

export function readErrorLog(): string {
  const text = load();
  return text.length > 0 ? text : EMPTY_LOG_SENTINEL;
}

export function clearErrorLog() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

export function ensureErrorLogSeeded() {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(SEED_KEY)) return;
    const entries = [
      line("D", "SyncWorker", "synced 12 bookings, 3 events (172 KB in 1.4s)", tsAgo(74)),
      line("D", "UploadManager", "POST /api/uploads 200 (1.2s)", tsAgo(46)),
      line("E", "NetworkMonitor", "timeout waiting for connectivity after 10s; will retry in 30s", tsAgo(18)),
      line("D", "CacheManager", "evicted 3 stale image variants (reclaimed 4.2 MB)", tsAgo(9)),
      line("F", "UncaughtException", "java.lang.IllegalStateException: no activity attached to window", tsAgo(4)),
      "\tat com.photoconnect.ui.activities.TakerDetailActivity.onResume(TakerDetailActivity.kt:214)",
      "\tat android.app.Activity.performResume(Activity.java:8765)",
      line("D", "ErrorConsoleRecorder", `log rotation applied (kept ${KEEP_BYTES} of ${MAX_BYTES} bytes)`, tsAgo(1)),
    ];
    save(entries.join("\n") + "\n");
    window.localStorage.setItem(SEED_KEY, "1");
  } catch {
    // ignore storage failures
  }
}
