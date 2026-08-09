"use client";

import * as React from "react";
import { appendErrorLogEntry } from "@/lib/error-console/demo-log";

export function ErrorConsoleRecorder() {
  React.useEffect(() => {
    const onError = (event: ErrorEvent) => {
      if (!event.message || event.message === "Script error.") return;
      const location = event.filename ? `\n\tat ${event.filename}:${event.lineno}:${event.colno}` : "";
      const stack = event.error && typeof event.error.stack === "string" ? `\n${event.error.stack}` : "";
      appendErrorLogEntry("E", "WebRuntime", `${event.message}${location}${stack}`);
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const message = reason instanceof Error ? reason.message : String(reason);
      const stack = reason instanceof Error && typeof reason.stack === "string" ? `\n${reason.stack}` : "";
      appendErrorLogEntry("E", "UnhandledRejection", `${message}${stack}`);
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
