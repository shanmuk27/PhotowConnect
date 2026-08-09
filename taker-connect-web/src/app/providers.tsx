"use client";

import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/components/auth-provider";
import { ToastProvider } from "@/components/ui/toast";
import { TourProvider } from "@/components/tour/app-tour";
import { ErrorConsoleRecorder } from "@/components/error-console/error-console-recorder";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <TourProvider>
            <ErrorConsoleRecorder />
            {children}
          </TourProvider>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
