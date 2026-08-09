"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/components/auth-provider";
import {
  loadDemoProfile,
  saveDemoProfile,
  loadDraft,
  saveDraft,
  clearDraft,
  readFileAsDataUrl,
  isValidGstin,
  emptyDraft,
  type VerificationDraft,
} from "@/lib/profile/demo-profile";
import * as C from "@/lib/profile/copy";
import { cn } from "@/lib/utils";

function simulate(delayMs: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, delayMs));
}

type VerificationRole = "taker" | "studio";
type DocStage = "idle" | "awaiting-second" | "ready";

interface DocState {
  stage: DocStage;
  firstUrl: string | null;
  secondUrl: string | null;
}

const idleDoc = (): DocState => ({ stage: "idle", firstUrl: null, secondUrl: null });

export function VerificationScreen({ roleOverride }: { roleOverride?: string }) {
  const router = useRouter();
  const { toast } = useToast();
  const { user, isAuthenticated } = useAuth();

  const role: VerificationRole =
    roleOverride === "taker" || roleOverride === "studio"
      ? roleOverride
      : user?.role === "taker"
        ? "taker"
        : "studio";

  const [profile, setProfile] = React.useState(() => loadDemoProfile(user?.id ?? 0));
  const [draft, setDraft] = React.useState<VerificationDraft>(() => loadDraft(role, user?.id ?? 0));
  const [portfolio, setPortfolio] = React.useState(draft.portfolio);
  const [maps, setMaps] = React.useState(draft.maps);
  const [gst, setGst] = React.useState(draft.gst);
  const [aadhaar, setAadhaar] = React.useState<DocState>(() =>
    draft.aadhaarDone ? { stage: "ready", firstUrl: null, secondUrl: null } : idleDoc(),
  );
  const [business, setBusiness] = React.useState<DocState>(() =>
    draft.businessDone ? { stage: "ready", firstUrl: null, secondUrl: null } : idleDoc(),
  );
  const [collaging, setCollaging] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [guard, setGuard] = React.useState<null | { type: "submit-leave" } | { type: "unsaved" }>(null);

  const aadhaarFrontRef = React.useRef<HTMLInputElement>(null);
  const aadhaarBackRef = React.useRef<HTMLInputElement>(null);
  const businessLicenseRef = React.useRef<HTMLInputElement>(null);
  const businessBoardRef = React.useRef<HTMLInputElement>(null);

  const locked = profile.verificationStatus === "approved" || profile.verified;
  const pending = profile.verificationStatus === "pending";
  const readOnly = locked || pending;

  if (!user || !isAuthenticated) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-foreground">{C.VERIFICATION_TITLE}</h1>
        <p className="text-sm text-surface-500 dark:text-dark-surface-600">Sign in to manage verification.</p>
        <Button size="lg" asChild>
          <Link href="/login?from=%2Fprofile%2Fverify">Sign in</Link>
        </Button>
      </div>
    );
  }

  const updateProfile = (patch: Partial<typeof profile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      saveDemoProfile(user.id, next);
      return next;
    });
  };

  const persistDraft = (next: VerificationDraft) => {
    setDraft(next);
    saveDraft(role, user.id, next);
  };

  const textDraftPatch = (overrides: Partial<VerificationDraft>): VerificationDraft => ({
    portfolio,
    maps,
    gst,
    aadhaarDone: aadhaar.stage === "ready",
    businessDone: business.stage === "ready",
    ...overrides,
  });

  /* ---------------- Document capture ---------------- */

  const pickAadhaarFirst = async (file: File) => {
    const dataUrl = await readFileAsDataUrl(file);
    setAadhaar({ stage: "awaiting-second", firstUrl: dataUrl, secondUrl: null });
    toast({ title: C.VERIFICATION_AADHAAR_NEXT_BACK, variant: "info" });
    persistDraft(textDraftPatch({ aadhaarDone: false }));
    setTimeout(() => aadhaarBackRef.current?.click(), 300);
  };

  const pickAadhaarSecond = async (file: File) => {
    const dataUrl = await readFileAsDataUrl(file);
    setCollaging(true);
    void simulate(900).then(() => {
      setCollaging(false);
      setAadhaar((prev) => ({ stage: "ready", firstUrl: prev.firstUrl, secondUrl: dataUrl }));
      persistDraft(textDraftPatch({ aadhaarDone: true }));
    });
  };

  const removeAadhaar = () => {
    setAadhaar(idleDoc());
    persistDraft(textDraftPatch({ aadhaarDone: false }));
  };

  const pickBusinessFirst = async (file: File) => {
    const dataUrl = await readFileAsDataUrl(file);
    setBusiness({ stage: "awaiting-second", firstUrl: dataUrl, secondUrl: null });
    toast({ title: C.VERIFICATION_SHOP_LICENSE_NEXT, variant: "info" });
    persistDraft(textDraftPatch({ businessDone: false }));
    setTimeout(() => businessBoardRef.current?.click(), 300);
  };

  const pickBusinessSecond = async (file: File) => {
    const dataUrl = await readFileAsDataUrl(file);
    setCollaging(true);
    void simulate(900).then(() => {
      setCollaging(false);
      setBusiness((prev) => ({ stage: "ready", firstUrl: prev.firstUrl, secondUrl: dataUrl }));
      persistDraft(textDraftPatch({ businessDone: true }));
    });
  };

  const removeBusiness = () => {
    setBusiness(idleDoc());
    persistDraft(textDraftPatch({ businessDone: false }));
  };

  /* ---------------- Validation ---------------- */

  const isFormValid = (): boolean => {
    if (readOnly) return false;
    if (role === "taker") {
      const linkFilled = portfolio.trim().length > 0;
      return linkFilled && aadhaar.stage === "ready";
    }
    const bizValid = business.stage === "ready";
    return bizValid;
  };

  const isPartiallyFilled = (): boolean =>
    portfolio.trim().length > 0 ||
    maps.trim().length > 0 ||
    gst.trim().length > 0 ||
    aadhaar.stage !== "idle" ||
    business.stage !== "idle";

  const handleSubmit = () => {
    if (readOnly || submitting) return;
    if (role === "taker") {
      if (!portfolio.trim()) {
        toast({ title: "Portfolio / Social link is required", variant: "error" });
        return;
      }
      if (aadhaar.stage !== "ready") {
        toast({ title: "Aadhaar document is required", variant: "error" });
        return;
      }
    } else {
      if (gst.trim() && !isValidGstin(gst)) {
        toast({ title: C.INVALID_GST_NUMBER, variant: "error" });
        return;
      }
      if (business.stage !== "ready") {
        toast({ title: "Business document is required", variant: "error" });
        return;
      }
    }
    setSubmitting(true);
    void simulate(900).then(() => {
      setSubmitting(false);
      clearDraft(role, user.id);
      updateProfile({ verificationStatus: "pending" });
      toast({ title: C.VERIFICATION_SUBMITTED_SUCCESS, variant: "success" });
      router.push("/profile");
    });
  };

  const handleLeave = () => {
    if (readOnly) {
      router.push("/profile");
      return;
    }
    if (isFormValid()) {
      setGuard({ type: "submit-leave" });
      return;
    }
    if (isPartiallyFilled()) {
      setGuard({ type: "unsaved" });
      return;
    }
    router.push("/profile");
  };

  const resetDemo = () => {
    clearDraft(role, user.id);
    updateProfile({ verificationStatus: "not_submitted", verified: false });
    setDraft(emptyDraft());
    setPortfolio("");
    setMaps("");
    setGst("");
    setAadhaar(idleDoc());
    setBusiness(idleDoc());
    toast({ title: "Demo verification reset", variant: "info" });
  };

  const badgeTone =
    profile.verificationStatus === "approved"
      ? "success"
      : profile.verificationStatus === "pending"
        ? "warning"
        : profile.verificationStatus === "rejected"
          ? "danger"
          : "danger";

  return (
    <div data-tour-id="tour-verify" className="mx-auto w-full max-w-xl px-4 pt-8 pb-20 sm:px-0">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{C.VERIFICATION_TITLE}</h1>
          <p className="mt-1 text-sm text-surface-500 dark:text-dark-surface-600">
            {role === "taker" ? "Creator verification" : "Studio verification"}
          </p>
        </div>
        <Badge tone={badgeTone} dot>
          {profile.verificationStatus === "approved"
            ? C.VERIFICATION_STATUS_APPROVED
            : profile.verificationStatus === "pending"
              ? C.VERIFICATION_STATUS_PENDING
              : profile.verificationStatus === "rejected"
                ? C.VERIFICATION_STATUS_REJECTED
                : C.VERIFICATION_STATUS_REQUIRED}
        </Badge>
      </div>

      <Button type="button" variant="ghost" size="sm" className="mb-4 -ml-2" onClick={handleLeave}>
        <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M19 12H5M12 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Back to profile
      </Button>

      {readOnly && (
        <Card className="mb-5 border-pending/40 bg-pending/5 p-4">
          <p className="text-sm font-semibold text-pending">
            {locked ? C.VERIFICATION_ALREADY_COMPLETE : C.VERIFICATION_PENDING_REVIEW}
          </p>
          <p className="mt-1 text-sm text-surface-500 dark:text-dark-surface-600">
            {locked ? C.VERIFICATION_ALREADY_COMPLETE_BODY : "Our team reviews the submitted documents."}
          </p>
          <Button type="button" variant="ghost" size="sm" className="mt-3" onClick={resetDemo}>
            Demo: reset verification
          </Button>
        </Card>
      )}

      <Card className="p-6 shadow-card-hover">
        <p className="mb-5 text-sm text-surface-500 dark:text-dark-surface-600">
          {role === "taker" ? C.TAKER_VERIFICATION_BODY : C.STUDIO_VERIFICATION_BODY}
        </p>

        {role === "taker" ? (
          <div className="flex flex-col gap-6">
            {/* Aadhaar */}
            <DocumentSection
              title={C.VERIFICATION_AADHAAR_CARD_TITLE}
              readyLabel={C.VERIFICATION_AADHAAR_READY}
              stage={aadhaar.stage}
              collaging={collaging}
              disabled={readOnly}
              onUpload={() => {
                if (aadhaar.stage === "awaiting-second") {
                  aadhaarBackRef.current?.click();
                } else {
                  aadhaarFrontRef.current?.click();
                }
              }}
              onRemove={removeAadhaar}
            >
              <input
                ref={aadhaarFrontRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void pickAadhaarFirst(file);
                  e.target.value = "";
                }}
              />
              <input
                ref={aadhaarBackRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void pickAadhaarSecond(file);
                  e.target.value = "";
                }}
              />
              {aadhaar.stage === "ready" && aadhaar.firstUrl && aadhaar.secondUrl && (
                <DocPreview firstUrl={aadhaar.firstUrl} secondUrl={aadhaar.secondUrl} />
              )}
              {aadhaar.stage === "awaiting-second" && aadhaar.firstUrl && (
                <DocPreview firstUrl={aadhaar.firstUrl} secondUrl={null} />
              )}
            </DocumentSection>

            {/* Portfolio */}
            <div className="flex flex-col gap-2">
              <Input
                name="verify-portfolio"
                label={C.VERIFICATION_PORTFOLIO_HINT}
                type="url"
                value={portfolio}
                placeholder="https://..."
                hint={C.VERIFICATION_PORTFOLIO_HELPER_UI}
                disabled={readOnly}
                onChange={(e) => {
                  setPortfolio(e.target.value);
                  persistDraft(textDraftPatch({ portfolio: e.target.value }));
                }}
              />
              <p className="text-xs text-surface-500 dark:text-dark-surface-600">{C.VERIFICATION_LINK_HELPER}</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {/* Maps + GST */}
            <div className="flex flex-col gap-4">
              <Input
                name="verify-maps"
                label={C.VERIFICATION_MAPS_LINK_HINT}
                type="url"
                value={maps}
                placeholder="https://maps.google.com/..."
                disabled={readOnly}
                onChange={(e) => {
                  setMaps(e.target.value);
                  persistDraft(textDraftPatch({ maps: e.target.value }));
                }}
              />
              <Input
                name="verify-gst"
                label={C.VERIFICATION_GST_HINT_OPTIONAL}
                value={gst}
                placeholder="e.g. 29ABCDE1234F1Z5"
                disabled={readOnly}
                hint={gst.trim() && !isValidGstin(gst) ? C.INVALID_GST_NUMBER : undefined}
                onChange={(e) => {
                  setGst(e.target.value);
                  persistDraft(textDraftPatch({ gst: e.target.value }));
                }}
              />
              <p className="text-xs text-surface-500 dark:text-dark-surface-600">{C.VERIFICATION_BUSINESS_PROOF_OPTIONS}</p>
            </div>

            {/* Business doc */}
            <DocumentSection
              title={C.VERIFICATION_BUSINESS_DOCUMENT_TITLE}
              readyLabel={C.VERIFICATION_BUSINESS_DOCUMENT_READY}
              stage={business.stage}
              collaging={collaging}
              disabled={readOnly}
              onUpload={() => {
                if (business.stage === "awaiting-second") {
                  businessBoardRef.current?.click();
                } else {
                  businessLicenseRef.current?.click();
                }
              }}
              onRemove={removeBusiness}
            >
              <input
                ref={businessLicenseRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void pickBusinessFirst(file);
                  e.target.value = "";
                }}
              />
              <input
                ref={businessBoardRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void pickBusinessSecond(file);
                  e.target.value = "";
                }}
              />
              {business.stage === "ready" && business.firstUrl && business.secondUrl && (
                <DocPreview firstUrl={business.firstUrl} secondUrl={business.secondUrl} />
              )}
              {business.stage === "awaiting-second" && business.firstUrl && (
                <DocPreview firstUrl={business.firstUrl} secondUrl={null} />
              )}
            </DocumentSection>

            {/* Owner Aadhaar */}
            <DocumentSection
              title={C.VERIFICATION_OWNER_AADHAAR_TITLE}
              readyLabel={C.VERIFICATION_AADHAAR_READY}
              stage={aadhaar.stage}
              collaging={collaging}
              disabled={readOnly}
              onUpload={() => {
                if (aadhaar.stage === "awaiting-second") {
                  aadhaarBackRef.current?.click();
                } else {
                  aadhaarFrontRef.current?.click();
                }
              }}
              onRemove={removeAadhaar}
            >
              <input
                ref={aadhaarFrontRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void pickAadhaarFirst(file);
                  e.target.value = "";
                }}
              />
              <input
                ref={aadhaarBackRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void pickAadhaarSecond(file);
                  e.target.value = "";
                }}
              />
              {aadhaar.stage === "ready" && aadhaar.firstUrl && aadhaar.secondUrl && (
                <DocPreview firstUrl={aadhaar.firstUrl} secondUrl={aadhaar.secondUrl} />
              )}
              {aadhaar.stage === "awaiting-second" && aadhaar.firstUrl && (
                <DocPreview firstUrl={aadhaar.firstUrl} secondUrl={null} />
              )}
            </DocumentSection>
          </div>
        )}

        <div className="mt-6 border-t border-outline-variant pt-5 dark:border-dark-surface-200">
          <Button type="button" size="lg" className="w-full" loading={submitting} disabled={!isFormValid()} onClick={handleSubmit}>
            {C.VERIFICATION_SUBMIT_BUTTON}
          </Button>
        </div>
      </Card>

      {/* Leave guards */}
      <Dialog
        open={guard?.type === "submit-leave"}
        onOpenChange={(next) => {
          if (!next) setGuard(null);
        }}
        title={C.VERIFICATION_SUBMIT_LEAVE_TITLE}
        className="max-w-sm"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setGuard(null)}>
              {C.CANCEL}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.push("/profile")}>
              {C.LEAVE}
            </Button>
            <Button type="button" onClick={handleSubmit}>
              {C.VERIFICATION_SUBMIT_BUTTON}
            </Button>
          </>
        }
      >
        <p className="text-sm text-surface-500 dark:text-dark-surface-600">{C.VERIFICATION_SUBMIT_LEAVE_BODY}</p>
      </Dialog>
      <Dialog
        open={guard?.type === "unsaved"}
        onOpenChange={(next) => {
          if (!next) setGuard(null);
        }}
        title={C.VERIFICATION_UNSAVED_CHANGES_TITLE}
        className="max-w-sm"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setGuard(null)}>
              {C.CANCEL}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                persistDraft(textDraftPatch({}));
                setGuard(null);
                toast({ title: C.DRAFT_SAVED, variant: "success" });
                router.push("/profile");
              }}
            >
              {C.SAVE_DRAFT}
            </Button>
            <Button type="button" onClick={() => router.push("/profile")}>
              {C.DISCARD}
            </Button>
          </>
        }
      >
        <p className="text-sm text-surface-500 dark:text-dark-surface-600">{C.VERIFICATION_UNSAVED_CHANGES_BODY}</p>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Document section                                                     */
/* ------------------------------------------------------------------ */

function DocumentSection({
  title,
  readyLabel,
  stage,
  collaging,
  disabled,
  onUpload,
  onRemove,
  children,
}: {
  title: string;
  readyLabel: string;
  stage: DocStage;
  collaging: boolean;
  disabled: boolean;
  onUpload: () => void;
  onRemove: () => void;
  children: React.ReactNode;
}) {
  const ready = stage === "ready";
  return (
    <div className="rounded-2xl border border-outline-variant p-4 dark:border-dark-surface-200">
      <div className="flex items-center justify-between gap-3">
        <p className={cn("text-sm font-semibold", ready ? "text-available" : "text-surface-500 dark:text-dark-surface-600")}>
          {ready ? readyLabel : title}
        </p>
        {collaging && <p className="text-xs font-medium text-brand-orange">{C.VERIFICATION_COLLAGING}</p>}
      </div>
      {stage === "awaiting-second" && !ready && (
        <p className="mt-1 text-xs text-brand-orange">Capture the second side…</p>
      )}
      {children}
      <div className="mt-3 flex gap-2">
        {!ready && (
          <Button type="button" variant="outline" size="sm" disabled={disabled || collaging} onClick={onUpload}>
            {C.ACTION_UPLOAD}
          </Button>
        )}
        {ready && (
          <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onRemove}>
            {C.ACTION_REMOVE}
          </Button>
        )}
      </div>
    </div>
  );
}

function DocPreview({ firstUrl, secondUrl }: { firstUrl: string; secondUrl: string | null }) {
  return (
    <div className="mt-3 flex gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={firstUrl} alt="Document front" className="h-32 flex-1 rounded-xl border border-outline-variant object-cover" />
      {secondUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={secondUrl} alt="Document back" className="h-32 flex-1 rounded-xl border border-outline-variant object-cover" />
      )}
    </div>
  );
}
