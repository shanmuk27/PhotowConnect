"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/components/auth-provider";
import { useTour } from "@/components/tour/app-tour";
import * as T from "@/lib/tour/copy";
import { ServicePickerDialog } from "@/components/shared/service-picker-dialog";
import { VerifyIdentityOtpDialog } from "@/components/profile/verify-otp-dialog";
import { ProfileTabs } from "@/components/profile/profile-tabs";
import { isValidPhone, isValidEmail } from "@/lib/auth/validation";
import { serviceSummary, customServiceSlug } from "@/lib/data/services";
import {
  lookupPincode,
  searchPlaces,
  pickBestPostOffice,
  locationChipText,
  type PostOffice,
} from "@/lib/data/post-offices";
import {
  loadDemoProfile,
  saveDemoProfile,
  socialSummary,
  readFileAsDataUrl,
  type DemoProfile,
  type DemoAvatarScope,
} from "@/lib/profile/demo-profile";
import * as C from "@/lib/profile/copy";
import * as AC from "@/lib/auth/copy";
import * as NC from "@/lib/notifications/copy";
import * as EC from "@/lib/error-console/copy";
import { ensureErrorLogSeeded, readErrorLog, clearErrorLog, EMPTY_LOG_SENTINEL } from "@/lib/error-console/demo-log";
import { cn } from "@/lib/utils";

function simulate(delayMs: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, delayMs));
}

const verificationBadge = (profile: DemoProfile): { label: string; tone: "danger" | "warning" | "success" } => {
  switch (profile.verificationStatus) {
    case "approved":
      return { label: C.VERIFICATION_STATUS_APPROVED, tone: "success" };
    case "pending":
      return { label: C.VERIFICATION_STATUS_PENDING, tone: "warning" };
    case "rejected":
      return { label: C.VERIFICATION_STATUS_REJECTED, tone: "danger" };
    default:
      return { label: C.VERIFICATION_STATUS_REQUIRED, tone: "danger" };
  }
};

export function ProfileScreen() {
  const router = useRouter();
  const { toast } = useToast();
  const { user, isAuthenticated, updateUser, logout } = useAuth();
  const { startTour } = useTour();

  const [profile, setProfile] = React.useState<DemoProfile>(() => loadDemoProfile(user?.id ?? 0));

  const isTaker = user?.role === "taker";
  const isClient = user?.role === "client";

  /* Avatar */
  const avatarInputRef = React.useRef<HTMLInputElement>(null);
  const [avatarBusy, setAvatarBusy] = React.useState(false);
  const [pendingAvatar, setPendingAvatar] = React.useState<string | null>(null);
  const [scopeOpen, setScopeOpen] = React.useState(false);
  const [scopeKey, setScopeKey] = React.useState(0);

  /* Edit dialogs */
  const [nameEmailOpen, setNameEmailOpen] = React.useState(false);
  const [nameEmailKey, setNameEmailKey] = React.useState(0);
  const [phoneOpen, setPhoneOpen] = React.useState(false);
  const [phoneKey, setPhoneKey] = React.useState(0);
  const [servicesOpen, setServicesOpen] = React.useState(false);
  const [servicesKey, setServicesKey] = React.useState(0);
  const [languagesOpen, setLanguagesOpen] = React.useState(false);
  const [languagesKey, setLanguagesKey] = React.useState(0);
  const [addressOpen, setAddressOpen] = React.useState(false);
  const [addressKey, setAddressKey] = React.useState(0);
  const [socialOpen, setSocialOpen] = React.useState(false);
  const [socialKey, setSocialKey] = React.useState(0);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleteKey, setDeleteKey] = React.useState(0);
  const [photoOptionsOpen, setPhotoOptionsOpen] = React.useState(false);
  const [photoOptionsKey, setPhotoOptionsKey] = React.useState(0);
  const [removePhotoOpen, setRemovePhotoOpen] = React.useState(false);
  const [removePhotoKey, setRemovePhotoKey] = React.useState(0);
  const [privacyOpen, setPrivacyOpen] = React.useState(false);
  const [errorConsoleOpen, setErrorConsoleOpen] = React.useState(false);
  const [errorConsoleKey, setErrorConsoleKey] = React.useState(0);

  if (!user || !isAuthenticated) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
        <Avatar size="xl" name={null} />
        <h1 className="text-2xl font-bold text-foreground">{C.PROFILE_TITLE}</h1>
        <p className="text-sm text-surface-500 dark:text-dark-surface-600">
          Sign in to manage your account, preferences, and creator profile.
        </p>
        <Button size="lg" asChild>
          <Link href="/login?from=%2Fprofile">Sign in</Link>
        </Button>
      </div>
    );
  }

  const updateProfile = (patch: Partial<DemoProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch };
      saveDemoProfile(user.id, next);
      return next;
    });
  };

  const commitIdentity = (patch: { name?: string; email?: string; phone?: string }) => {
    updateUser({ ...user, name: patch.name ?? user.name, email: patch.email ?? user.email, phone: patch.phone ?? user.phone });
    toast({ title: C.SAVED_CHANGES, variant: "success" });
  };

  const handleAvatarPicked = async (file: File) => {
    if (avatarBusy) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setPendingAvatar(dataUrl);
      if (isTaker) {
        setScopeKey((k) => k + 1);
        setScopeOpen(true);
      } else {
        setAvatarBusy(true);
        void simulate(700).then(() => {
          setAvatarBusy(false);
          updateProfile({ avatarDataUrl: dataUrl });
          toast({ title: C.PROFILE_PHOTO_UPDATED, variant: "success" });
        });
      }
    } catch {
      toast({ title: C.PROFILE_PHOTO_UPLOAD_FAILED("Could not read image"), variant: "error" });
    }
  };

  const handleAvatarScope = (scope: DemoAvatarScope) => {
    setAvatarBusy(true);
    void simulate(700).then(() => {
      setAvatarBusy(false);
      const dataUrl = pendingAvatar;
      setPendingAvatar(null);
      if (dataUrl) {
        updateProfile({ avatarDataUrl: dataUrl, avatarScope: scope });
        toast({ title: C.PROFILE_PHOTO_UPDATED, variant: "success" });
      }
    });
  };

  const handleDeleteAccount = () => {
    setDeleteKey((k) => k + 1);
    setDeleteOpen(true);
  };

  const confirmDelete = () => {
    void simulate(600).then(() => {
      logout();
      toast({ title: C.ACCOUNT_DELETED, variant: "success" });
      router.push("/login");
    });
  };

  const openPhotoOptions = () => {
    setPhotoOptionsKey((k) => k + 1);
    setPhotoOptionsOpen(true);
  };

  const openRemovePhoto = () => {
    setRemovePhotoKey((k) => k + 1);
    setRemovePhotoOpen(true);
  };

  const confirmRemovePhoto = () => {
    void simulate(500).then(() => {
      updateProfile({ avatarDataUrl: null });
      toast({ title: C.PROFILE_PHOTO_REMOVED, variant: "success" });
    });
  };

  const openNameEmail = () => {
    setNameEmailKey((k) => k + 1);
    setNameEmailOpen(true);
  };
  const openPhone = () => {
    setPhoneKey((k) => k + 1);
    setPhoneOpen(true);
  };
  const openServices = () => {
    setServicesKey((k) => k + 1);
    setServicesOpen(true);
  };
  const openLanguages = () => {
    setLanguagesKey((k) => k + 1);
    setLanguagesOpen(true);
  };
  const openAddress = () => {
    setAddressKey((k) => k + 1);
    setAddressOpen(true);
  };
  const openSocial = () => {
    setSocialKey((k) => k + 1);
    setSocialOpen(true);
  };

  const currentName = user.name || "";
  const currentEmail = user.email || "";
  const currentPhone = user.phone || "";
  const servicesValue = profile.services.length > 0 ? C.EDIT_PROFILE_SERVICES_YEARS(serviceSummary(profile.services), profile.years) : C.EDIT_PROFILE_NONE;
  const languagesValue = profile.languages.trim() || C.EDIT_PROFILE_NONE;
  const addressValue = [profile.address.city, profile.address.state, profile.address.pincode].filter(Boolean).join(", ") || C.EDIT_PROFILE_NONE;
  const socialValue = profile.socialLinks.length > 0 ? socialSummary(profile.socialLinks) : C.EDIT_PROFILE_NONE;
  const vBadge = verificationBadge(profile);

  const phoneDisplay = currentPhone || C.NOT_FOUND;
  const nameEmailDisplay = [currentName, currentEmail].filter(Boolean).join(" / ") || C.CLIENT_ACCOUNT_DEFAULT_NAME;

  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-8 pb-20 sm:px-0">
      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{C.PROFILE_TITLE}</h1>
        <p className="mt-1 text-sm text-surface-500 dark:text-dark-surface-600">{C.PROFILE_DESCRIPTION}</p>
      </div>

      {/* Avatar + identity */}
      <Card data-tour-id="tour-profile" className="p-6 shadow-card-hover">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <button
            type="button"
            onClick={openPhotoOptions}
            className="group relative shrink-0 rounded-full"
            disabled={avatarBusy}
            aria-label={C.CHANGE_PHOTO}
          >
            <Avatar src={profile.avatarDataUrl} name={currentName} size="xl" />
            <span className="absolute inset-0 grid place-items-center rounded-full bg-black/0 transition-colors group-hover:bg-black/30">
              <svg className="size-7 text-white opacity-0 transition-opacity group-hover:opacity-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" transform="rotate(90 12 12)" />
              </svg>
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h2 className="text-lg font-bold text-foreground">{currentName || C.CLIENT_ACCOUNT_DEFAULT_NAME}</h2>
              <Badge tone="navy">{isTaker ? "Creator" : "Client"}</Badge>
              {profile.verified && <Badge tone="success" dot>{C.VERIFICATION_STATUS_APPROVED}</Badge>}
            </div>
            <p className="mt-1 text-sm text-surface-500 dark:text-dark-surface-600">{currentEmail}</p>
            <p className="text-sm text-surface-500 dark:text-dark-surface-600">{phoneDisplay}</p>
          </div>
        </div>
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleAvatarPicked(file);
            e.target.value = "";
          }}
        />
        <div className="mt-4 border-t border-outline-variant pt-4 dark:border-dark-surface-200">
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" variant="outline" size="sm" onClick={openPhotoOptions} loading={avatarBusy}>
              {C.CHANGE_PHOTO}
            </Button>
            <Button type="button" variant="ghost" size="sm" asChild>
              <Link href="/profile/verify">
                {C.VERIFICATION_TITLE}
                <span className={cn("ml-1", vBadge.tone === "success" ? "text-available" : vBadge.tone === "warning" ? "text-pending" : "text-booked")}>
                  · {vBadge.label}
                </span>
              </Link>
            </Button>
          </div>
        </div>
      </Card>

      {/* Posts / Saved / Liked / Reviews tabs */}
      <ProfileTabs user={user} />

      {/* Rows */}
      <h3 className="mt-8 mb-2 px-1 text-sm font-bold uppercase tracking-wide text-surface-500 dark:text-dark-surface-600">
        {C.ACCOUNT_SETTINGS}
      </h3>
      <Card className="divide-y divide-outline-variant overflow-hidden dark:divide-dark-surface-200">
        <ProfileRow label={C.EDIT_PROFILE_NAME_EMAIL} value={nameEmailDisplay} onClick={openNameEmail} />
        <ProfileRow label={C.PHONE_NUMBER} value={phoneDisplay} onClick={openPhone} />
        {isTaker && (
          <>
            <ProfileRow label={C.EDIT_PROFILE_SERVICES} value={servicesValue} onClick={openServices} />
            <ProfileRow label={C.EDIT_PROFILE_LANGUAGES} value={languagesValue} onClick={openLanguages} />
            <ProfileRow label={C.EDIT_PROFILE_ADDRESS} value={addressValue} onClick={openAddress} />
            <ProfileRow label={C.EDIT_PROFILE_SOCIAL} value={socialValue} onClick={openSocial} />
          </>
        )}
        <ProfileRow label={NC.HELP_SUPPORT} value="Get answers and submit a support ticket." onClick={() => router.push("/help")} />
        <ProfileRow
          label={EC.SETTINGS_SYNC_LOGS}
          value={EC.SETTINGS_ERROR_LOGS}
          onClick={() => {
            ensureErrorLogSeeded();
            setErrorConsoleKey((k) => k + 1);
            setErrorConsoleOpen(true);
          }}
        />
        <ProfileRow label={C.PRIVACY} value="How TakerConnect uses your data." onClick={() => setPrivacyOpen(true)} />
        <ProfileRow
          label={T.APP_TOUR_REPLAY}
          value="Walk through the key screens of the app."
          onClick={() => startTour(isTaker ? "creator" : "client")}
        />
      </Card>

      {/* Demo role preview */}
      <Card className="mt-6 p-4">
        <p className="text-sm text-surface-500 dark:text-dark-surface-600">
          Demo mode: preview the {isTaker ? "client" : "creator"} profile variant to see the other editing options.
        </p>
        <Button
          type="button"
          variant="tonal"
          size="sm"
          className="mt-3"
          onClick={() => updateUser({ ...user, role: isTaker ? "client" : "taker" })}
        >
          Switch to {isTaker ? "Client" : "Creator"} preview
        </Button>
      </Card>

      {/* Danger zone */}
      <Card className="mt-6 border-booked/30 p-5">
        <h3 className="text-base font-bold text-booked">{C.DELETE_ACCOUNT_TITLE}</h3>
        <p className="mt-1 text-sm text-surface-500 dark:text-dark-surface-600">
          {isClient ? C.DELETE_CLIENT_ACCOUNT_MESSAGE : C.DELETE_ACCOUNT_MESSAGE}
        </p>
        <Button type="button" variant="danger" size="sm" className="mt-4" onClick={handleDeleteAccount}>
          {C.DELETE}
        </Button>
      </Card>

      {/* Dialogs */}
      <NameEmailDialog
        key={`name-email-${nameEmailKey}`}
        open={nameEmailOpen}
        onOpenChange={setNameEmailOpen}
        currentName={currentName}
        currentEmail={currentEmail}
        onCommit={commitIdentity}
      />
      <PhoneDialog
        key={`phone-${phoneKey}`}
        open={phoneOpen}
        onOpenChange={setPhoneOpen}
        currentPhone={currentPhone}
        onCommit={commitIdentity}
      />
      {isTaker && (
        <>
          <ServicesDialog
            key={`services-${servicesKey}`}
            open={servicesOpen}
            onOpenChange={setServicesOpen}
            profile={profile}
            onCommit={updateProfile}
          />
          <LanguagesDialog
            key={`languages-${languagesKey}`}
            open={languagesOpen}
            onOpenChange={setLanguagesOpen}
            value={profile.languages}
            onCommit={updateProfile}
          />
          <AddressDialog
            key={`address-${addressKey}`}
            open={addressOpen}
            onOpenChange={setAddressOpen}
            address={profile.address}
            onCommit={updateProfile}
          />
          <SocialDialog
            key={`social-${socialKey}`}
            open={socialOpen}
            onOpenChange={setSocialOpen}
            links={profile.socialLinks}
            onCommit={updateProfile}
          />
        </>
      )}
      <ScopeDialog
        key={`scope-${scopeKey}`}
        open={scopeOpen}
        onOpenChange={setScopeOpen}
        current={profile.avatarScope}
        onChoose={handleAvatarScope}
      />
      <PhotoOptionsDialog
        key={`photo-options-${photoOptionsKey}`}
        open={photoOptionsOpen}
        onOpenChange={setPhotoOptionsOpen}
        isTaker={isTaker}
        onChangePhoto={() => avatarInputRef.current?.click()}
        onRemovePhoto={openRemovePhoto}
      />
      <RemovePhotoDialog key={`remove-photo-${removePhotoKey}`} open={removePhotoOpen} onOpenChange={setRemovePhotoOpen} onConfirm={confirmRemovePhoto} />
      <PrivacyDialog open={privacyOpen} onOpenChange={setPrivacyOpen} />
      <ErrorConsoleDialog key={`error-console-${errorConsoleKey}`} open={errorConsoleOpen} onOpenChange={setErrorConsoleOpen} />
      <DeleteAccountDialog key={`delete-${deleteKey}`} open={deleteOpen} onOpenChange={setDeleteOpen} onConfirm={confirmDelete} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Row                                                                  */
/* ------------------------------------------------------------------ */

function ProfileRow({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-surface-100 dark:hover:bg-dark-surface-100"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground">{label}</span>
        <span className="mt-0.5 block truncate text-sm text-surface-500 dark:text-dark-surface-600">{value}</span>
      </span>
      <svg className="size-4 shrink-0 text-surface-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="m9 18 6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Avatar scope                                                         */
/* ------------------------------------------------------------------ */

function ScopeDialog({
  open,
  onOpenChange,
  current,
  onChoose,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current: DemoAvatarScope;
  onChoose: (scope: DemoAvatarScope) => void;
}) {
  const [chosen, setChosen] = React.useState<DemoAvatarScope>(current);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={C.PHOTO_SCOPE_TITLE}
      className="max-w-sm"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {C.CANCEL}
          </Button>
          <Button type="button" onClick={() => onChoose(chosen)}>
            {C.UPLOAD}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-2">
        {(
          [
            ["public", C.PHOTO_SCOPE_PUBLIC],
            ["profile-only", C.PHOTO_SCOPE_PROFILE_ONLY],
          ] as [DemoAvatarScope, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setChosen(key)}
            className={cn(
              "flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition-all",
              chosen === key ? "border-brand-orange bg-brand-orange-light/50" : "border-outline-variant hover:border-brand-orange/50",
            )}
          >
            <span
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full border-2",
                chosen === key ? "border-brand-orange bg-brand-orange text-white" : "border-surface-400",
              )}
              aria-hidden
            >
              {chosen === key && (
                <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            <span className="text-sm font-semibold text-foreground">{label}</span>
          </button>
        ))}
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Delete account                                                       */
/* ------------------------------------------------------------------ */

function DeleteAccountDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={C.DELETE_ACCOUNT_TITLE}
      className="max-w-sm"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {C.CANCEL}
          </Button>
          <Button type="button" variant="danger" onClick={onConfirm}>
            {C.DELETE}
          </Button>
        </>
      }
    >
      <p className="text-sm text-surface-500 dark:text-dark-surface-600">This action cannot be undone.</p>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Photo options                                                        */
/* ------------------------------------------------------------------ */

function PhotoOptionsDialog({
  open,
  onOpenChange,
  isTaker,
  onChangePhoto,
  onRemovePhoto,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isTaker: boolean;
  onChangePhoto: () => void;
  onRemovePhoto: () => void;
}) {
  const items = isTaker ? [C.CHANGE_PHOTO, C.REMOVE_PHOTO] : [C.CHANGE_PHOTO];
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={C.PROFILE_PHOTO_OPTIONS}
      className="max-w-sm"
    >
      <div className="flex flex-col gap-2">
        {items.map((label, index) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              onOpenChange(false);
              if (index === 0) onChangePhoto();
              else onRemovePhoto();
            }}
            className="flex w-full items-center gap-3 rounded-2xl border-2 border-outline-variant p-3 text-left text-sm font-semibold text-foreground transition-all hover:border-brand-orange/50"
          >
            {label}
          </button>
        ))}
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Remove profile photo                                                 */
/* ------------------------------------------------------------------ */

function RemovePhotoDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={C.REMOVE_PROFILE_PHOTO_TITLE}
      className="max-w-sm"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {C.CANCEL}
          </Button>
          <Button type="button" variant="danger" onClick={onConfirm}>
            {C.REMOVE_PHOTO}
          </Button>
        </>
      }
    >
      <p className="text-sm text-surface-500 dark:text-dark-surface-600">{C.REMOVE_PROFILE_PHOTO_MESSAGE}</p>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Privacy                                                              */
/* ------------------------------------------------------------------ */

function PrivacyDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={C.PRIVACY}
      className="max-w-md"
      footer={
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
          {NC.CLOSE}
        </Button>
      }
    >
      <div className="whitespace-pre-line text-sm leading-relaxed text-surface-500 dark:text-dark-surface-600">
        {C.PRIVACY_BODY}
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Error console                                                        */
/* ------------------------------------------------------------------ */

function ErrorConsoleDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { toast } = useToast();
  const [log, setLog] = React.useState(() => readErrorLog());

  const handleCopy = () => {
    const text = log === EMPTY_LOG_SENTINEL ? "" : log;
    void navigator.clipboard.writeText(text).then(() => {
      toast({ title: EC.COPIED_TO_CLIPBOARD, variant: "success" });
    });
  };

  const handleClear = () => {
    clearErrorLog();
    setLog(readErrorLog());
    toast({ title: EC.ERROR_CONSOLE_LOG_CLEARED, variant: "success" });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={EC.ERROR_CONSOLE_TITLE}
      className="max-w-2xl"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => setLog(readErrorLog())}>
            {EC.ERROR_CONSOLE_REFRESH}
          </Button>
          <Button type="button" variant="outline" onClick={handleCopy}>
            {EC.ERROR_CONSOLE_COPY}
          </Button>
          <Button type="button" variant="danger" onClick={handleClear}>
            {EC.ERROR_CONSOLE_CLEAR}
          </Button>
        </>
      }
    >
      <p className="mb-3 text-sm text-surface-500 dark:text-dark-surface-600">{EC.ERROR_CONSOLE_HINT}</p>
      <pre className="max-h-[50vh] overflow-y-auto whitespace-pre-wrap break-words rounded-2xl bg-surface-100 p-3 font-mono text-xs leading-relaxed text-foreground dark:bg-dark-surface-100">
        {log === EMPTY_LOG_SENTINEL ? EC.ERROR_CONSOLE_EMPTY : log}
      </pre>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Name & email                                                         */
/* ------------------------------------------------------------------ */

function NameEmailDialog({
  open,
  onOpenChange,
  currentName,
  currentEmail,
  onCommit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentName: string;
  currentEmail: string;
  onCommit: (patch: { name?: string; email?: string; phone?: string }) => void;
}) {
  const { toast } = useToast();
  const [name, setName] = React.useState(currentName);
  const [email, setEmail] = React.useState(currentEmail);
  const [nameError, setNameError] = React.useState<string | undefined>(undefined);
  const [emailError, setEmailError] = React.useState<string | undefined>(undefined);
  const [verifyOpen, setVerifyOpen] = React.useState(false);
  const [verifyKey, setVerifyKey] = React.useState(0);

  const save = () => {
    setNameError(undefined);
    setEmailError(undefined);
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    if (!cleanName) {
      setNameError(C.NAME_REQUIRED);
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      setEmailError(AC.ERROR_EMAIL);
      return;
    }
    if (cleanEmail.toLowerCase() !== currentEmail.toLowerCase()) {
      setVerifyKey((k) => k + 1);
      setVerifyOpen(true);
      return;
    }
    onCommit({ name: cleanName, email: cleanEmail });
    onOpenChange(false);
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={onOpenChange}
        title={C.EDIT_PROFILE_NAME_EMAIL}
        className="max-w-md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {C.CANCEL}
            </Button>
            <Button type="button" onClick={save}>
              {C.SAVE_CHANGES}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input name="profile-name" label="Full Name *" value={name} error={nameError} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          <Input
            name="profile-email"
            label="Email *"
            type="email"
            value={email}
            error={emailError}
            hint={email.toLowerCase() !== currentEmail.toLowerCase() ? `${C.VERIFY_EMAIL}: we'll send a code to ${email}.` : undefined}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
      </Dialog>
      {open && (
        <VerifyIdentityOtpDialog
          key={verifyKey}
          open={verifyOpen}
          onOpenChange={(next) => {
            setVerifyOpen(next);
            if (!next) toast({ title: "Email change cancelled", variant: "info" });
          }}
          title={C.VERIFY_EMAIL}
          identity={email.trim()}
          isEmail
          onVerified={() => {
            setVerifyOpen(false);
            onCommit({ name: name.trim(), email: email.trim() });
            onOpenChange(false);
          }}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Phone                                                                */
/* ------------------------------------------------------------------ */

function PhoneDialog({
  open,
  onOpenChange,
  currentPhone,
  onCommit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentPhone: string;
  onCommit: (patch: { name?: string; email?: string; phone?: string }) => void;
}) {
  const { toast } = useToast();
  const [phone, setPhone] = React.useState(currentPhone.replace(/\D/g, "").slice(-10));
  const [phoneError, setPhoneError] = React.useState<string | undefined>(undefined);
  const [verifyOpen, setVerifyOpen] = React.useState(false);
  const [verifyKey, setVerifyKey] = React.useState(0);

  const save = () => {
    setPhoneError(undefined);
    const clean = phone.replace(/\D/g, "").slice(-10);
    if (clean.length !== 10 || !isValidPhone(clean)) {
      setPhoneError(AC.ERROR_PHONE);
      return;
    }
    if (clean === currentPhone.replace(/\D/g, "").slice(-10)) {
      onOpenChange(false);
      return;
    }
    setVerifyKey((k) => k + 1);
    setVerifyOpen(true);
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={onOpenChange}
        title={C.PHONE_NUMBER}
        className="max-w-sm"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {C.CANCEL}
            </Button>
            <Button type="button" onClick={save}>
              {C.SAVE_CHANGES}
            </Button>
          </>
        }
      >
        <Input
          name="profile-phone"
          label={C.PHONE_NUMBER}
          inputMode="numeric"
          maxLength={10}
          value={phone}
          error={phoneError}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(-10))}
        />
      </Dialog>
      {open && (
        <VerifyIdentityOtpDialog
          key={verifyKey}
          open={verifyOpen}
          onOpenChange={(next) => {
            setVerifyOpen(next);
            if (!next) toast({ title: "Phone change cancelled", variant: "info" });
          }}
          title={C.VERIFY_PHONE}
          identity={phone.replace(/\D/g, "").slice(-10)}
          isEmail={false}
          onVerified={() => {
            setVerifyOpen(false);
            onCommit({ phone: phone.replace(/\D/g, "").slice(-10) });
            onOpenChange(false);
          }}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Services & experience                                                */
/* ------------------------------------------------------------------ */

function ServicesDialog({
  open,
  onOpenChange,
  profile,
  onCommit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: DemoProfile;
  onCommit: (patch: Partial<DemoProfile>) => void;
}) {
  const { toast } = useToast();
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [pickerKey, setPickerKey] = React.useState(0);
  const [draftServices, setDraftServices] = React.useState<string[]>(profile.services);
  const [years, setYears] = React.useState(profile.years > 0 ? String(profile.years) : "");
  const [customOpen, setCustomOpen] = React.useState(false);
  const [customValue, setCustomValue] = React.useState("");

  const save = () => {
    if (draftServices.length === 0) {
      toast({ title: C.SELECT_AT_LEAST_ONE_SERVICE, variant: "error" });
      return;
    }
    onCommit({ services: draftServices, years: Number(years) || 0 });
    onOpenChange(false);
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={onOpenChange}
        title={C.EDIT_PROFILE_SERVICES}
        className="max-w-md"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {C.CANCEL}
            </Button>
            <Button type="button" onClick={save}>
              {C.SAVE_CHANGES}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-foreground">Service types *</label>
            <button
              type="button"
              onClick={() => {
                setPickerKey((k) => k + 1);
                setPickerOpen(true);
              }}
              className="flex h-10 w-full items-center justify-between rounded-xl border border-outline-variant bg-surface-0 px-3 text-left text-sm text-foreground transition-colors focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/25 focus:outline-none dark:border-dark-surface-300 dark:bg-dark-surface-0"
            >
              <span className="truncate">{serviceSummary(draftServices)}</span>
              <svg className="size-4 shrink-0 text-surface-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <Input
            name="profile-years"
            label="Years of experience *"
            inputMode="numeric"
            value={years}
            placeholder="e.g. 5"
            onChange={(e) => setYears(e.target.value.replace(/\D/g, ""))}
          />
        </div>
      </Dialog>
      {open && (
        <ServicePickerDialog
          key={pickerKey}
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          initial={draftServices}
          onCommit={(draft) => {
            setDraftServices(draft);
            if (draft.includes("other")) {
              setCustomValue("");
              setCustomOpen(true);
            }
          }}
        />
      )}
      <Dialog
        open={customOpen}
        onOpenChange={setCustomOpen}
        title={C.ADD_CUSTOM_SERVICE}
        className="max-w-sm"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setCustomOpen(false)}>
              {C.CANCEL}
            </Button>
            <Button
              type="button"
              onClick={() => {
                const slug = customServiceSlug(customValue);
                if (slug && !draftServices.includes(slug)) {
                  setDraftServices((prev) => [...prev, slug]);
                }
                setCustomOpen(false);
              }}
            >
              {C.DONE}
            </Button>
          </>
        }
      >
        <Input
          name="custom-service"
          label={C.SERVICE_OTHER_HINT}
          placeholder={C.SERVICE_OTHER_HINT}
          value={customValue}
          onChange={(e) => setCustomValue(e.target.value)}
        />
      </Dialog>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Languages                                                            */
/* ------------------------------------------------------------------ */

function LanguagesDialog({
  open,
  onOpenChange,
  value,
  onCommit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string;
  onCommit: (patch: Partial<DemoProfile>) => void;
}) {
  const [languages, setLanguages] = React.useState(value);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={C.EDIT_PROFILE_LANGUAGES}
      className="max-w-sm"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {C.CANCEL}
          </Button>
          <Button
            type="button"
            onClick={() => {
              onCommit({ languages: languages.trim() });
              onOpenChange(false);
            }}
          >
            {C.SAVE_CHANGES}
          </Button>
        </>
      }
    >
      <Input
        name="profile-languages"
        label={C.EDIT_PROFILE_LANGUAGES}
        placeholder="e.g. English, Hindi, Tamil"
        value={languages}
        onChange={(e) => setLanguages(e.target.value)}
      />
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Address                                                              */
/* ------------------------------------------------------------------ */

function AddressDialog({
  open,
  onOpenChange,
  address,
  onCommit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  address: DemoProfile["address"];
  onCommit: (patch: Partial<DemoProfile>) => void;
}) {
  const { toast } = useToast();
  const [pincode, setPincode] = React.useState(address.pincode);
  const [area, setArea] = React.useState(address.area);
  const [city, setCity] = React.useState(address.city);
  const [state, setState] = React.useState(address.state);
  const [pincodeError, setPincodeError] = React.useState<string | undefined>(undefined);
  const [applying, setApplying] = React.useState(false);
  const [lookupBusy, setLookupBusy] = React.useState(false);
  const [suggestions, setSuggestions] = React.useState<PostOffice[]>([]);

  const applyPostOffice = (po: PostOffice) => {
    setApplying(true);
    setArea(po.city);
    setCity(po.city);
    setState(po.state);
    if (po.pincode) setPincode(po.pincode);
    setApplying(false);
    setSuggestions([]);
  };

  const handlePincodeChange = (value: string) => {
    setPincode(value);
    setPincodeError(undefined);
    if (applying) return;
    if (value.length === 6) {
      setLookupBusy(true);
      void simulate(450).then(() => {
        setLookupBusy(false);
        const matches = lookupPincode(value);
        if (matches.length > 0) {
          applyPostOffice(pickBestPostOffice(matches));
          setPincodeError(undefined);
        } else {
          setPincodeError(AC.LOCATION_LOOKUP_FAILED);
        }
      });
    } else {
      setSuggestions([]);
    }
  };

  const handleCityChange = (value: string) => {
    setCity(value);
    if (applying) return;
    if (value.trim().length >= 3) {
      setSuggestions(searchPlaces(value));
    } else {
      setSuggestions([]);
    }
  };

  const save = () => {
    if (pincode.length !== 6) {
      toast({ title: AC.REGISTER_PINCODE_INVALID, variant: "error" });
      return;
    }
    if (!city.trim()) {
      toast({ title: AC.REGISTER_CITY_MISSING, variant: "error" });
      return;
    }
    if (!state.trim()) {
      toast({ title: AC.REGISTER_STATE_MISSING, variant: "error" });
      return;
    }
    onCommit({ address: { pincode, area: area.trim() || city.trim(), city: city.trim(), state: state.trim() } });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={C.EDIT_PROFILE_ADDRESS}
      className="max-w-md"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {C.CANCEL}
          </Button>
          <Button type="button" onClick={save}>
            {C.SAVE_CHANGES}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input
          name="profile-pincode"
          label="Pincode *"
          placeholder="560001"
          inputMode="numeric"
          maxLength={6}
          value={pincode}
          error={pincodeError}
          disabled={lookupBusy}
          onChange={(e) => handlePincodeChange(e.target.value.replace(/\D/g, ""))}
        />
        {lookupBusy && <p className="text-xs text-surface-500 dark:text-dark-surface-600">Looking up pincode…</p>}
        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((po) => (
              <button
                key={`${po.city}-${po.pincode}`}
                type="button"
                onClick={() => applyPostOffice(po)}
                className="rounded-full border border-outline-variant bg-surface-100 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-brand-orange hover:text-brand-orange dark:border-dark-surface-300 dark:bg-dark-surface-100"
              >
                {locationChipText(po)}
              </button>
            ))}
          </div>
        )}
        <Input name="profile-area" label="Area / locality *" value={area} onChange={(e) => setArea(e.target.value)} disabled={lookupBusy} />
        <Input name="profile-city" label="City *" value={city} onChange={(e) => handleCityChange(e.target.value)} disabled={lookupBusy} />
        <Input name="profile-state" label="State *" value={state} onChange={(e) => setState(e.target.value)} disabled={lookupBusy} />
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Social accounts                                                      */
/* ------------------------------------------------------------------ */

function SocialDialog({
  open,
  onOpenChange,
  links,
  onCommit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  links: string[];
  onCommit: (patch: Partial<DemoProfile>) => void;
}) {
  const { toast } = useToast();
  const [portfolio, setPortfolio] = React.useState(links[0] ?? "");
  const [extras, setExtras] = React.useState<string[]>(links.slice(1));

  const addLink = () => {
    if (extras.length >= 2) {
      toast({ title: AC.REGISTER_MAX_LINKS, variant: "warning" });
      return;
    }
    setExtras((prev) => [...prev, ""]);
  };

  const save = () => {
    const collected = [portfolio, ...extras].map((l) => l.trim()).filter(Boolean);
    onCommit({ socialLinks: Array.from(new Set(collected)) });
    onOpenChange(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={C.EDIT_PROFILE_SOCIAL}
      className="max-w-md"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {C.CANCEL}
          </Button>
          <Button type="button" onClick={save}>
            {C.SAVE_CHANGES}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input
          name="profile-portfolio"
          label={C.EDIT_PROFILE_SOCIAL}
          type="url"
          value={portfolio}
          placeholder="https://..."
          onChange={(e) => setPortfolio(e.target.value)}
        />
        {extras.map((link, index) => (
          <div key={index} className="flex items-end gap-2">
            <div className="flex-1">
              <Input
                name={`profile-link-${index}`}
                label={index === 0 ? C.ADDITIONAL_LINK_HINT : C.ADDITIONAL_LINK_2_HINT}
                type="url"
                value={link}
                placeholder="https://..."
                onChange={(e) => setExtras((prev) => prev.map((l, i) => (i === index ? e.target.value : l)))}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mb-1"
              aria-label="Remove link"
              onClick={() => setExtras((prev) => prev.filter((_, i) => i !== index))}
            >
              <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
              </svg>
            </Button>
          </div>
        ))}
        <Button type="button" variant="ghost" size="sm" className="w-fit" onClick={addLink}>
          <span className="mr-1 text-base leading-none">+</span>
          {AC.ADD_ANOTHER_LINK}
        </Button>
      </div>
    </Dialog>
  );
}
