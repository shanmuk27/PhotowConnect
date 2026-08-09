"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import * as C from "@/lib/profile/copy";

function simulate(delayMs: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, delayMs));
}

/**
 * Mirrors the mobile EditProfileActivity.showVerifyIdentityOtpDialog().
 * Used when a user changes their email or phone so the change is confirmed
 * with a 6-digit code. Demo: any 6-digit code verifies.
 */
export function VerifyIdentityOtpDialog({
  open,
  onOpenChange,
  title,
  identity,
  isEmail,
  onVerified,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  identity: string;
  isEmail: boolean;
  onVerified: () => void;
}) {
  const [status, setStatus] = React.useState(() =>
    isEmail ? C.EDIT_PROFILE_OTP_SENT_EMAIL(identity) : C.EDIT_PROFILE_OTP_SENT_PHONE(identity),
  );
  const [otp, setOtp] = React.useState("");
  const [otpError, setOtpError] = React.useState<string | undefined>(undefined);
  const [verified, setVerified] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const verify = (code: string) => {
    if (busy || verified || code.length !== 6) return;
    setBusy(true);
    setStatus(C.EDIT_PROFILE_OTP_VERIFYING);
    void simulate(700).then(() => {
      setBusy(false);
      setVerified(true);
      setOtpError(undefined);
      setStatus(C.EDIT_PROFILE_OTP_VERIFIED);
    });
  };

  const save = () => {
    if (!verified || busy) return;
    setBusy(true);
    void simulate(500).then(() => {
      setBusy(false);
      onVerified();
      onOpenChange(false);
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      className="max-w-sm"
      footer={
        <>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            {C.CANCEL}
          </Button>
          <Button type="button" loading={busy} disabled={!verified} onClick={save}>
            {C.SAVE_CHANGES}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="text-sm text-surface-500 dark:text-dark-surface-600">{status}</p>
        <Input
          name="identity-otp"
          label={C.ENTER_OTP_CODE}
          placeholder="••••••"
          inputMode="numeric"
          maxLength={6}
          value={otp}
          error={otpError}
          hint={C.DEMO_OTP_HINT}
          disabled={verified || busy}
          onChange={(e) => {
            const value = e.target.value.replace(/\D/g, "");
            setOtp(value);
            setOtpError(undefined);
            if (value.length === 6) verify(value);
          }}
        />
      </div>
    </Dialog>
  );
}
