"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/components/auth-provider";
import { PasswordField } from "@/components/auth/password-field";
import { LanguageDialog } from "@/components/auth/language-dialog";
import {
  normalizeLoginIdentity,
  isValidPhone,
  isValidEmail,
  identityDisplayName,
} from "@/lib/auth/validation";
import * as C from "@/lib/auth/copy";

function simulate(delayMs: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, delayMs));
}

interface LoginScreenProps {
  from?: string;
}

export function LoginScreen({ from }: LoginScreenProps) {
  const router = useRouter();
  const { toast } = useToast();
  const { setSession } = useAuth();

  const [identity, setIdentity] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [identityError, setIdentityError] = React.useState<string | undefined>(undefined);
  const [passwordError, setPasswordError] = React.useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = React.useState(false);

  const [forgotOpen, setForgotOpen] = React.useState(false);
  const [supportOpen, setSupportOpen] = React.useState(false);
  const [langOpen, setLangOpen] = React.useState(false);
  const [supportKey, setSupportKey] = React.useState(0);
  const [langKey, setLangKey] = React.useState(0);

  const handleLogin = () => {
    const ident = normalizeLoginIdentity(identity);
    const pass = password.trim();
    setIdentityError(undefined);
    setPasswordError(undefined);

    if (!ident) {
      setIdentityError(C.LOGIN_IDENTITY_REQUIRED);
      return;
    }
    if (!pass) {
      setPasswordError(C.LOGIN_PASSWORD_REQUIRED);
      return;
    }
    const isEmail = ident.includes("@");
    if (isEmail ? !isValidEmail(ident) : !isValidPhone(ident)) {
      setIdentityError(isEmail ? C.ERROR_EMAIL : C.ERROR_PHONE);
      return;
    }
    if (pass.length < 6) {
      setPasswordError(C.ERROR_PASSWORD_SHORT);
      return;
    }

    setSubmitting(true);
    void simulate(600).then(() => {
      const user = {
        id: 1,
        name: identityDisplayName(ident),
        email: isEmail ? ident.toLowerCase() : "",
        phone: isEmail ? null : ident,
        role: "client",
      } as const;
      setSession(user, "demo-access-token");
      setSubmitting(false);
      toast({ title: C.WELCOME_BACK, description: C.WELCOME_DEMO_SIGNED_IN, variant: "success" });
      if (from && from.startsWith("/") && from !== "/login" && from !== "/register") {
        router.push(from);
      } else {
        router.push("/profile");
      }
    });
  };

  const handleGoogle = () => {
    toast({ title: C.GOOGLE_SIGN_IN_NOT_CONFIGURED, variant: "info" });
  };

  const handleGuest = () => {
    toast({ title: C.GUEST_MODE, variant: "info" });
    router.push("/");
  };

  return (
    <div className="mx-auto w-full max-w-md px-4 pt-8 pb-16 sm:px-0">
      {/* Hero */}
      <div className="gradient-hero relative overflow-hidden rounded-3xl px-6 pt-5 pb-14 text-white">
        <div className="pointer-events-none absolute -top-16 -right-16 size-52 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-16 size-48 rounded-full bg-white/5 blur-2xl" />

        <div className="relative flex items-center justify-between gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-white/10 backdrop-blur-sm">
            <BrandMark className="size-8" />
          </span>
          <button
            type="button"
            onClick={() => {
              setLangKey((k) => k + 1);
              setLangOpen(true);
            }}
            className="inline-flex h-8 items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-2"
          >
            <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z" />
            </svg>
            {C.AUTH_LANGUAGE_BUTTON}
          </button>
        </div>

        <div className="relative mt-8 flex flex-col items-center pb-2 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-white/15 backdrop-blur-sm">
            <BrandMark className="size-11" />
          </span>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">{C.WELCOME_BACK}</h1>
          <p className="mt-1.5 max-w-64 text-sm leading-relaxed text-white/80">{C.TAGLINE}</p>
        </div>
      </div>

      {/* Form card */}
      <Card className="-mt-8 p-6 shadow-card-hover sm:p-7">
        <p className="text-sm leading-relaxed text-surface-500 dark:text-dark-surface-600">{C.LOGIN_AUTO_ROLE_HINT}</p>

        <div className="mt-4 rounded-xl border border-dashed border-outline-variant bg-surface-100/60 px-3.5 py-2.5 text-xs leading-relaxed text-surface-500 dark:border-dark-surface-300 dark:bg-dark-surface-100/60 dark:text-dark-surface-600">
          Demo mode: any valid phone or email + a 6+ character password signs in.
        </div>

        <form
          className="mt-6 flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            handleLogin();
          }}
        >
          <Input
            name="identity"
            label={C.LOGIN_IDENTITY_HINT}
            placeholder={C.LOGIN_IDENTITY_HINT}
            autoComplete="username"
            value={identity}
            error={identityError}
            onChange={(e) => setIdentity(e.target.value)}
          />
          <PasswordField
            name="password"
            label={C.PASSWORD}
            placeholder="••••••••"
            autoComplete="current-password"
            value={password}
            error={passwordError}
            onChange={(e) => setPassword(e.target.value)}
          />

          <div className="-mt-1 flex justify-end">
            <button
              type="button"
              onClick={() => setForgotOpen(true)}
              className="text-sm font-semibold text-brand-orange hover:underline"
            >
              {C.FORGOT_PASSWORD}
            </button>
          </div>

          <Button type="submit" size="lg" loading={submitting}>
            {C.LOGIN}
          </Button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-outline-variant dark:bg-dark-surface-200" />
          <span className="text-xs font-medium text-surface-500 dark:text-dark-surface-600">{C.OR_CONTINUE_WITH}</span>
          <div className="h-px flex-1 bg-outline-variant dark:bg-dark-surface-200" />
        </div>

        <div className="flex flex-col gap-2.5">
          <Button type="button" variant="outline" size="lg" className="w-full" onClick={handleGoogle}>
            <svg className="size-4" viewBox="0 0 24 24" aria-hidden>
              <path fill="#4285F4" d="M21.6 12.23c0-.68-.06-1.36-.18-2.02H12v3.82h5.38a4.83 4.83 0 0 1-2.1 3.17v2.63h3.39c1.98-1.83 3.13-4.52 3.13-7.6Z" />
              <path fill="#34A853" d="M12 22c2.84 0 5.22-.94 6.96-2.55l-3.39-2.63c-.94.63-2.14 1-3.57 1-2.75 0-5.08-1.86-5.91-4.36H2.6v2.72A10 10 0 0 0 12 22Z" />
              <path fill="#FBBC05" d="M6.09 13.46a6.02 6.02 0 0 1 0-3.92V6.82H2.6a10 10 0 0 0 0 9l3.49-2.36Z" />
              <path fill="#EA4335" d="M12 4.5c1.55 0 2.94.53 4.03 1.57l3.02-3.02A10 10 0 0 0 2.6 6.82L6.09 9.2C6.92 6.72 9.25 4.5 12 4.5Z" />
            </svg>
            {C.CONTINUE_WITH_GOOGLE}
          </Button>

          <Button type="button" variant="ghost" size="lg" className="w-full" onClick={handleGuest}>
            {C.GUEST_BROWSE}
          </Button>
        </div>

        <Button type="button" variant="link" className="mx-auto mt-3" onClick={() => { setSupportKey((k) => k + 1); setSupportOpen(true); }}>
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="2" y="4" width="20" height="16" rx="3" />
            <path d="m3 5 9 7 9-7" />
          </svg>
          {C.LOGIN_SUPPORT_BUTTON}
        </Button>

        <div className="mt-6 flex items-center justify-center gap-1 border-t border-outline-variant pt-5 text-sm dark:border-dark-surface-200">
          <span className="text-surface-500 dark:text-dark-surface-600">{C.NEW_TO_PHOTOCONNECT}</span>
          <Link href="/register" className="font-bold text-brand-orange hover:underline">
            {C.SIGN_UP}
          </Link>
        </div>
      </Card>

      <ForgotPasswordDialog open={forgotOpen} onOpenChange={setForgotOpen} onReset={() => setPassword("")} />
      <SupportDialog key={`support-${supportKey}`} open={supportOpen} onOpenChange={setSupportOpen} initialContact={identity} />
      <LanguageDialog key={`lang-${langKey}`} open={langOpen} onOpenChange={setLangOpen} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Forgot password                                                      */
/* ------------------------------------------------------------------ */

function ForgotPasswordDialog({
  open,
  onOpenChange,
  onReset,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReset: () => void;
}) {
  const { toast } = useToast();

  const [identity, setIdentity] = React.useState("");
  const [identityError, setIdentityError] = React.useState<string | undefined>(undefined);
  const [identityLocked, setIdentityLocked] = React.useState(false);
  const [codeSent, setCodeSent] = React.useState(false);
  const [otp, setOtp] = React.useState("");
  const [otpError, setOtpError] = React.useState<string | undefined>(undefined);
  const [otpVerified, setOtpVerified] = React.useState(false);
  const [verifiedOtp, setVerifiedOtp] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [newPassError, setNewPassError] = React.useState<string | undefined>(undefined);
  const [confirmPassError, setConfirmPassError] = React.useState<string | undefined>(undefined);
  const [status, setStatus] = React.useState(C.FORGOT_PASSWORD_BODY);
  const [busy, setBusy] = React.useState(false);

  const reset = () => {
    setIdentity("");
    setIdentityError(undefined);
    setIdentityLocked(false);
    setCodeSent(false);
    setOtp("");
    setOtpError(undefined);
    setOtpVerified(false);
    setVerifiedOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setNewPassError(undefined);
    setConfirmPassError(undefined);
    setStatus(C.FORGOT_PASSWORD_BODY);
    setBusy(false);
  };

  const sendCode = () => {
    const ident = normalizeLoginIdentity(identity);
    setIdentityError(undefined);
    if (!ident) {
      setIdentityError(C.LOGIN_IDENTITY_REQUIRED);
      return;
    }
    const isEmail = ident.includes("@");
    if (isEmail ? !isValidEmail(ident) : !isValidPhone(ident)) {
      setIdentityError(isEmail ? C.ERROR_EMAIL : C.ERROR_PHONE);
      return;
    }
    setBusy(true);
    setIdentityLocked(true);
    setOtpVerified(false);
    setVerifiedOtp("");
    setStatus(C.RESET_PASSWORD_SENDING_CODE);
    void simulate(700).then(() => {
      setBusy(false);
      setCodeSent(true);
      setOtp("");
      setOtpError(undefined);
      setStatus(isEmail ? C.RESET_CODE_SENT_EMAIL : C.RESET_CODE_SENT);
    });
  };

  const verifyOtp = (code: string) => {
    if (busy || otpVerified || code.length !== 6 || code === verifiedOtp) return;
    setBusy(true);
    setStatus(C.RESET_PASSWORD_VERIFYING_CODE);
    void simulate(700).then(() => {
      setBusy(false);
      setOtpVerified(true);
      setVerifiedOtp(code);
      setOtpError(undefined);
      setStatus(C.RESET_PASSWORD_CODE_VERIFIED);
    });
  };

  const handleOtpChange = (value: string) => {
    setOtp(value);
    setOtpError(undefined);
    if (value !== verifiedOtp) {
      setOtpVerified(false);
    }
    if (value.length === 6) verifyOtp(value);
  };

  const submitReset = () => {
    setOtpError(undefined);
    setNewPassError(undefined);
    setConfirmPassError(undefined);
    if (otp.length !== 6) {
      setOtpError(C.RESET_OTP_HINT);
      return;
    }
    if (!otpVerified) {
      setOtpError(C.RESET_PASSWORD_VERIFY_CODE_FIRST);
      return;
    }
    if (newPassword.length < 6) {
      setNewPassError(C.ERROR_PASSWORD_SHORT);
      return;
    }
    if (newPassword !== confirmPassword) {
      setConfirmPassError(C.ERROR_PASSWORDS_NO_MATCH);
      return;
    }
    setBusy(true);
    setStatus(C.RESET_PASSWORD_UPDATING);
    void simulate(800).then(() => {
      setBusy(false);
      onOpenChange(false);
      onReset();
      toast({ title: C.RESET_PASSWORD_SUCCESS, variant: "success" });
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) reset();
        onOpenChange(next);
      }}
      title={C.FORGOT_PASSWORD_TITLE}
      description={status}
      className="max-w-md"
      footer={
        <>
          <Button type="button" variant="outline" loading={busy} onClick={sendCode}>
            {C.SEND_RESET_CODE}
          </Button>
          {codeSent && (
            <Button type="button" loading={busy} disabled={!otpVerified} onClick={submitReset}>
              {C.RESET_PASSWORD}
            </Button>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input
          name="reset-identity"
          label={C.RESET_IDENTITY_HINT}
          placeholder={C.RESET_IDENTITY_HINT}
          value={identity}
          error={identityError}
          disabled={identityLocked}
          autoComplete="username"
          onChange={(e) => setIdentity(e.target.value)}
        />
        {codeSent && (
          <>
            <Input
              name="reset-otp"
              label={C.RESET_OTP_HINT}
              placeholder="••••••"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              error={otpError}
              hint={C.DEMO_OTP_HINT}
              disabled={otpVerified || busy}
              onChange={(e) => handleOtpChange(e.target.value.replace(/\D/g, ""))}
            />
            <PasswordField
              name="reset-new-password"
              label={C.PASSWORD}
              value={newPassword}
              error={newPassError}
              autoComplete="new-password"
              disabled={!otpVerified || busy}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <PasswordField
              name="reset-confirm-password"
              label={C.CONFIRM_PASSWORD}
              value={confirmPassword}
              error={confirmPassError}
              autoComplete="new-password"
              disabled={!otpVerified || busy}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </>
        )}
      </div>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Contact support                                                      */
/* ------------------------------------------------------------------ */

function SupportDialog({
  open,
  onOpenChange,
  initialContact,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialContact: string;
}) {
  const { toast } = useToast();
  const [contact, setContact] = React.useState(initialContact);
  const [problem, setProblem] = React.useState("");
  const [contactError, setContactError] = React.useState<string | undefined>(undefined);
  const [problemError, setProblemError] = React.useState<string | undefined>(undefined);
  const [sending, setSending] = React.useState(false);

  const send = () => {
    const normalized = contact.includes("@") ? contact.trim() : normalizeLoginIdentity(contact);
    setContactError(undefined);
    setProblemError(undefined);
    if (!normalized) {
      setContactError(C.LOGIN_SUPPORT_CONTACT_REQUIRED);
      return;
    }
    const valid = normalized.includes("@") ? isValidEmail(normalized) : isValidPhone(normalized);
    if (!valid) {
      setContactError(C.LOGIN_SUPPORT_CONTACT_INVALID);
      return;
    }
    if (!problem.trim()) {
      setProblemError(C.LOGIN_SUPPORT_PROBLEM_REQUIRED);
      return;
    }
    setSending(true);
    void simulate(900)
      .then(() => {
        toast({ title: C.LOGIN_SUPPORT_SENT, variant: "success" });
        onOpenChange(false);
      })
      .catch(() => {
        toast({ title: C.LOGIN_SUPPORT_FAILED, variant: "error" });
        setSending(false);
      });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={C.LOGIN_SUPPORT_TITLE}
      description={C.LOGIN_SUPPORT_BODY}
      className="max-w-md"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={sending}>
            {C.CANCEL}
          </Button>
          <Button type="button" loading={sending} onClick={send}>
            {C.HELP_SUPPORT_SEND}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input
          name="support-contact"
          label={C.LOGIN_SUPPORT_CONTACT_HINT}
          placeholder={C.LOGIN_SUPPORT_CONTACT_HINT}
          value={contact}
          error={contactError}
          disabled={sending}
          onChange={(e) => setContact(e.target.value)}
        />
        <Input
          name="support-problem"
          label={C.LOGIN_SUPPORT_PROBLEM_HINT}
          placeholder={C.LOGIN_SUPPORT_PROBLEM_HINT}
          value={problem}
          error={problemError}
          disabled={sending}
          onChange={(e) => setProblem(e.target.value)}
        />
      </div>
    </Dialog>
  );
}
