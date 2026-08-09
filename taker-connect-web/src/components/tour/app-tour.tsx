"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";
import { stepsForRole, type TourRole, type TourStep } from "@/lib/tour/steps";
import { getTourIdentity, hasSeenTour, markTourDone } from "@/lib/tour/store";
import * as C from "@/lib/tour/copy";

interface TourContextValue {
  startTour: (role: TourRole) => void;
}

const TourContext = React.createContext<TourContextValue | null>(null);

export function useTour(): TourContextValue {
  const ctx = React.useContext(TourContext);
  if (!ctx) throw new Error("useTour must be used within <TourProvider>");
  return ctx;
}

function roleForUser(isAuthenticated: boolean, role?: string): TourRole {
  if (!isAuthenticated) return "guest";
  return role === "taker" ? "creator" : "client";
}

interface SpotlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function TourProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const [active, setActive] = React.useState(false);
  const [role, setRole] = React.useState<TourRole>("guest");
  const [stepIndex, setStepIndex] = React.useState(0);

  const startTour = React.useCallback((nextRole: TourRole) => {
    setRole(nextRole);
    setStepIndex(0);
    setActive(true);
  }, []);

  const finishTour = React.useCallback(() => {
    const identity = getTourIdentity(isAuthenticated, user?.id);
    markTourDone(role, identity);
    setActive(false);
  }, [isAuthenticated, role, user?.id]);

  const goToStep = React.useCallback((index: number) => {
    setStepIndex(index);
  }, []);

  const contextValue = React.useMemo(() => ({ startTour }), [startTour]);

  React.useEffect(() => {
    if (active) return;
    const roleFor = roleForUser(isAuthenticated, user?.role);
    const identity = getTourIdentity(isAuthenticated, user?.id);
    if (hasSeenTour(roleFor, identity)) return;
    const timer = window.setTimeout(() => {
      if (window.location.pathname !== "/") return;
      startTour(roleFor);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [active, isAuthenticated, user?.id, user?.role, startTour]);

  return (
    <TourContext.Provider value={contextValue}>
      {children}
      {active && (
        <TourOverlay
          role={role}
          stepIndex={stepIndex}
          onStep={goToStep}
          onFinish={finishTour}
        />
      )}
    </TourContext.Provider>
  );
}

function TourOverlay({
  role,
  stepIndex,
  onStep,
  onFinish,
}: {
  role: TourRole;
  stepIndex: number;
  onStep: (index: number) => void;
  onFinish: () => void;
}) {
  const router = useRouter();
  const steps = React.useMemo(() => stepsForRole(role), [role]);
  const step = steps[stepIndex] as TourStep;
  const isLast = stepIndex === steps.length - 1;

  const [spotlight, setSpotlight] = React.useState<SpotlightRect | null>(null);
  const [targetFound, setTargetFound] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    let tries = 0;
    let settle: number | undefined;
    let scan: number | undefined;

    const attempt = () => {
      if (cancelled) return;
      tries += 1;
      const el = step?.target
        ? document.querySelector<HTMLElement>(`[data-tour-id="${step.target}"]`)
        : null;

      if (!el && tries < 40) {
        scan = window.setTimeout(attempt, 80);
        return;
      }
      if (!el) {
        setTargetFound(false);
        setSpotlight(null);
        return;
      }

      el.scrollIntoView({ block: "center", behavior: "auto" });
      settle = window.setTimeout(() => {
        if (cancelled) return;
        const rect = el.getBoundingClientRect();
        if (rect.width < 4 || rect.height < 4) {
          if (tries < 40) {
            scan = window.setTimeout(attempt, 80);
            return;
          }
        }
        setTargetFound(true);
        setSpotlight({
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        });
      }, 150);
    };

    if (step?.href && step.href !== window.location.pathname) {
      router.push(step.href);
      scan = window.setTimeout(attempt, 300);
    } else {
      scan = window.setTimeout(attempt, 80);
    }

    return () => {
      cancelled = true;
      if (settle) window.clearTimeout(settle);
      if (scan) window.clearTimeout(scan);
    };
  }, [stepIndex, step, router]);

  React.useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onFinish();
      if (event.key === "Enter") {
        if (isLast) onFinish();
        else onStep(stepIndex + 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isLast, onFinish, onStep, stepIndex]);

  React.useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, []);

  const skip = () => onFinish();

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label={step.title}>
      <div className="absolute inset-0" onClick={skip} aria-hidden />

      <div
        className="pointer-events-none absolute rounded-2xl border-2 border-white"
        style={{
          left: spotlight?.left ?? 0,
          top: spotlight?.top ?? 0,
          width: spotlight?.width ?? 0,
          height: spotlight?.height ?? 0,
          boxShadow: targetFound ? "0 0 0 9999px rgba(2, 6, 23, 0.55)" : "none",
          transition: "left 200ms ease, top 200ms ease, width 200ms ease, height 200ms ease",
        }}
      />

      <div className="absolute inset-x-0 bottom-6 flex justify-center px-4">
        <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-outline-variant bg-surface-0 shadow-2xl dark:border-dark-surface-200 dark:bg-dark-surface-0">
          <div className="flex items-center justify-between gap-2 border-b border-outline-variant/60 px-5 py-3 dark:border-dark-surface-200">
            <p className="text-xs font-bold uppercase tracking-wider text-brand-orange">
              {C.TOUR_PROGRESS(stepIndex + 1, steps.length)}
            </p>
            <button
              type="button"
              onClick={skip}
              className="text-sm font-semibold text-surface-500 transition-colors hover:text-booked dark:text-dark-surface-600"
            >
              {C.TOUR_SKIP}
            </button>
          </div>
          <div className="px-5 py-4">
            <h3 className="text-base font-bold text-foreground">{step.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-surface-500 dark:text-dark-surface-600">{step.body}</p>
          </div>
          <div className="flex justify-end gap-2 px-5 pb-5">
            {isLast ? (
              <Button type="button" variant="gradient" onClick={onFinish}>
                {C.TOUR_DONE}
              </Button>
            ) : (
              <Button type="button" onClick={() => onStep(stepIndex + 1)}>
                {C.TOUR_NEXT}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
