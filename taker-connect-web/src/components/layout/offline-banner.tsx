"use client";

import * as React from "react";

export function OfflineBanner() {
  const [online, setOnline] = React.useState<boolean>(() =>
    typeof window === "undefined" ? true : navigator.onLine,
  );

  React.useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  if (online) return null;

  return (
    <div className="bg-red-600 px-4 py-3 text-center text-sm text-white">
      <p className="font-semibold">No Internet Connection</p>
      <p className="mt-0.5">Please check your Wi-Fi or data connection and try again.</p>
      <button
        type="button"
        onClick={() => {
          setOnline(navigator.onLine);
          if (!navigator.onLine) window.location.reload();
        }}
        className="mt-2 rounded-full border border-white/40 px-4 py-1 text-xs font-semibold hover:bg-white/10"
      >
        Retry
      </button>
    </div>
  );
}
