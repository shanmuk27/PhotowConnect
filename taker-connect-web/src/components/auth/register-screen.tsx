"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog } from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { PasswordField } from "@/components/auth/password-field";
import { LanguageDialog } from "@/components/auth/language-dialog";
import { useCountdown, formatOtpTimer } from "@/hooks/use-countdown";
import { ServicePickerDialog } from "@/components/shared/service-picker-dialog";
import { isValidPhone, isValidEmail } from "@/lib/auth/validation";
import { serviceSummary, customServiceSlug } from "@/lib/data/services";
import {
  lookupPincode,
  searchPlaces,
  pickBestPostOffice,
  locationChipText,
  type PostOffice,
} from "@/lib/data/post-offices";
import * as C from "@/lib/auth/copy";
import { cn } from "@/lib/utils";

const OTP_DURATION_SECONDS = 180;

function simulate(delayMs: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, delayMs));
}

const stepCounter = (current: number, total: number) => `Step ${current} of ${total}`;

type VerifyStage = "idle" | "pending" | "verified";

export function RegisterScreen() {
  const router = useRouter();
  const { toast } = useToast();

  const [currentStep, setCurrentStep] = React.useState(1);
  const [isTakerMode, setIsTakerMode] = React.useState(false);
  const [langOpen, setLangOpen] = React.useState(false);
  const [langKey, setLangKey] = React.useState(0);
  const [submitting, setSubmitting] = React.useState(false);

  // Contact
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [phoneError, setPhoneError] = React.useState<string | undefined>(undefined);
  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState<string | undefined>(undefined);

  // Security
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [passError, setPassError] = React.useState<string | undefined>(undefined);
  const [confirmPassError, setConfirmPassError] = React.useState<string | undefined>(undefined);

  // Location
  const [pincode, setPincode] = React.useState("");
  const [area, setArea] = React.useState("");
  const [city, setCity] = React.useState("");
  const [state, setState] = React.useState("");
  const [pincodeError, setPincodeError] = React.useState<string | undefined>(undefined);
  const [applyingLocation, setApplyingLocation] = React.useState(false);
  const [lockedPincode, setLockedPincode] = React.useState("");
  const [resolvedPincode, setResolvedPincode] = React.useState("");
  const [suggestions, setSuggestions] = React.useState<PostOffice[]>([]);
  const [lookupBusy, setLookupBusy] = React.useState(false);

  // Service (taker)
  const [selectedServices, setSelectedServices] = React.useState<string[]>([]);
  const [servicePickerOpen, setServicePickerOpen] = React.useState(false);
  const [servicePickerKey, setServicePickerKey] = React.useState(0);
  const [customServiceOpen, setCustomServiceOpen] = React.useState(false);
  const [customServiceValue, setCustomServiceValue] = React.useState("");
  const [yearsExp, setYearsExp] = React.useState("");
  const [languages, setLanguages] = React.useState("");
  const [portfolioUrl, setPortfolioUrl] = React.useState("");
  const [extraLinks, setExtraLinks] = React.useState<string[]>([]);

  const maxSteps = isTakerMode ? 5 : 3;
  const isLastStep = currentStep === maxSteps;

  const validateStep = (): boolean => {
    if (currentStep === 2) {
      if (!name.trim()) {
        toast({ title: C.NAME_REQUIRED, variant: "error" });
        return false;
      }
      if (!isValidPhone(phone)) {
        setPhoneError(C.ERROR_PHONE);
        toast({ title: C.ERROR_PHONE, variant: "error" });
        return false;
      }
      if (!email.trim()) {
        toast({ title: C.EMAIL_REQUIRED, variant: "error" });
        return false;
      }
      if (!isValidEmail(email)) {
        setEmailError(C.ERROR_EMAIL);
        toast({ title: C.ERROR_EMAIL, variant: "error" });
        return false;
      }
      if (phoneStage !== "verified") {
        toast({ title: C.VERIFY_PHONE_FIRST, variant: "error" });
        return false;
      }
      if (emailStage !== "verified") {
        toast({ title: C.VERIFY_EMAIL_FIRST, variant: "error" });
        return false;
      }
      return true;
    }
    if (currentStep === 3) {
      setPassError(undefined);
      setConfirmPassError(undefined);
      if (password.length < 6) {
        setPassError(C.ERROR_PASSWORD_SHORT);
        return false;
      }
      if (password !== confirmPassword) {
        setConfirmPassError(C.ERROR_PASSWORDS_NO_MATCH);
        return false;
      }
      return true;
    }
    if (currentStep === 4) {
      if (pincode.length !== 6) {
        toast({ title: C.REGISTER_PINCODE_INVALID, variant: "error" });
        return false;
      }
      if (!city.trim()) {
        toast({ title: C.REGISTER_CITY_MISSING, variant: "error" });
        return false;
      }
      if (!state.trim()) {
        toast({ title: C.REGISTER_STATE_MISSING, variant: "error" });
        return false;
      }
      if (resolvedPincode !== pincode) {
        toast({ title: C.LOCATION_MATCH_REQUIRED, variant: "error" });
        return false;
      }
      return true;
    }
    if (currentStep === 5) {
      if (selectedServices.length === 0) {
        toast({ title: C.SELECT_AT_LEAST_ONE_SERVICE, variant: "error" });
        return false;
      }
      return true;
    }
    return true;
  };

  const moveNext = () => {
    if (!validateStep()) return;
    if (!isLastStep) {
      setCurrentStep((s) => s + 1);
      return;
    }
    setSubmitting(true);
    void simulate(900).then(() => {
      setSubmitting(false);
      toast({ title: C.REGISTER_SUCCESS_SIGN_IN, variant: "success" });
      router.push("/login");
    });
  };

  /* ---------------- Phone OTP ---------------- */
  const phoneCountdown = useCountdown();
  const [phoneStage, setPhoneStage] = React.useState<VerifyStage>("idle");
  const [phoneOtp, setPhoneOtp] = React.useState("");
  const [phoneOtpError, setPhoneOtpError] = React.useState<string | undefined>(undefined);
  const [phoneSending, setPhoneSending] = React.useState(false);
  const [phoneVerifying, setPhoneVerifying] = React.useState(false);

  const sendPhoneOtp = () => {
    if (phoneStage === "pending") {
      phoneCountdown.stop();
      setPhoneStage("idle");
      setPhoneOtp("");
      setPhoneOtpError(undefined);
      return;
    }
    if (!isValidPhone(phone)) {
      setPhoneError(C.ERROR_PHONE);
      return;
    }
    setPhoneError(undefined);
    setPhoneSending(true);
    void simulate(600).then(() => {
      setPhoneSending(false);
      setPhoneStage("pending");
      setPhoneOtp("");
      setPhoneOtpError(undefined);
      phoneCountdown.start(OTP_DURATION_SECONDS);
      toast({ title: C.PHONE_OTP_SENT, variant: "success" });
    });
  };

  const verifyPhoneOtp = (code: string) => {
    if (phoneVerifying || phoneStage !== "pending" || code.length !== 6) return;
    setPhoneVerifying(true);
    void simulate(600).then(() => {
      setPhoneVerifying(false);
      setPhoneStage("verified");
      setPhoneOtpError(undefined);
      phoneCountdown.stop();
      toast({ title: C.PHONE_VERIFIED_SUCCESS, variant: "success" });
    });
  };

  const handlePhoneChange = (value: string) => {
    setPhone(value);
    setPhoneError(undefined);
    if (phoneStage === "verified") {
      setPhoneStage("idle");
    }
  };

  const phoneExpired = phoneStage === "pending" && phoneCountdown.remaining === 0;
  const phoneTimerLabel =
    phoneCountdown.remaining !== null && phoneCountdown.remaining > 0
      ? `${C.OTP_TIMER}${formatOtpTimer(phoneCountdown.remaining)}`
      : phoneExpired
        ? C.OTP_EXPIRED
        : "";

  /* ---------------- Email OTP ---------------- */
  const emailCountdown = useCountdown();
  const [emailStage, setEmailStage] = React.useState<VerifyStage>("idle");
  const [emailOtp, setEmailOtp] = React.useState("");
  const [emailOtpError, setEmailOtpError] = React.useState<string | undefined>(undefined);
  const [emailSending, setEmailSending] = React.useState(false);
  const [emailVerifying, setEmailVerifying] = React.useState(false);

  const sendEmailOtp = () => {
    if (emailStage === "pending") {
      emailCountdown.stop();
      setEmailStage("idle");
      setEmailOtp("");
      setEmailOtpError(undefined);
      return;
    }
    if (!isValidEmail(email)) {
      setEmailError(C.ERROR_EMAIL);
      return;
    }
    setEmailError(undefined);
    setEmailSending(true);
    void simulate(600).then(() => {
      setEmailSending(false);
      setEmailStage("pending");
      setEmailOtp("");
      setEmailOtpError(undefined);
      emailCountdown.start(OTP_DURATION_SECONDS);
      toast({ title: C.EMAIL_OTP_SENT, variant: "success" });
    });
  };

  const verifyEmailOtp = (code: string) => {
    if (emailVerifying || emailStage !== "pending" || code.length !== 6) return;
    setEmailVerifying(true);
    void simulate(600).then(() => {
      setEmailVerifying(false);
      setEmailStage("verified");
      setEmailOtpError(undefined);
      emailCountdown.stop();
      toast({ title: C.EMAIL_VERIFIED_SUCCESS, variant: "success" });
    });
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setEmailError(undefined);
    if (emailStage === "verified") {
      setEmailStage("idle");
    }
  };

  const emailExpired = emailStage === "pending" && emailCountdown.remaining === 0;
  const emailTimerLabel =
    emailCountdown.remaining !== null && emailCountdown.remaining > 0
      ? `${C.OTP_TIMER}${formatOtpTimer(emailCountdown.remaining)}`
      : emailExpired
        ? C.OTP_EXPIRED
        : "";

  /* ---------------- Location ---------------- */
  const unlockLocationFields = () => {
    setLockedPincode("");
    setResolvedPincode("");
    setArea("");
    setCity("");
    setState("");
    setSuggestions([]);
  };

  const applyPostOffice = (po: PostOffice, lock: boolean) => {
    setApplyingLocation(true);
    setArea(po.city);
    setCity(po.city);
    setState(po.state);
    if (po.pincode) setPincode(po.pincode);
    setApplyingLocation(false);
    setSuggestions([]);
    if (lock && po.pincode) {
      setLockedPincode(po.pincode);
      setResolvedPincode(po.pincode);
    }
  };

  const handlePincodeChange = (value: string) => {
    setPincode(value);
    setPincodeError(undefined);
    if (applyingLocation) return;
    if (value !== lockedPincode) {
      unlockLocationFields();
    }
    if (value.length === 6) {
      setLookupBusy(true);
      void simulate(450).then(() => {
        setLookupBusy(false);
        const matches = lookupPincode(value);
        if (matches.length > 0) {
          applyPostOffice(pickBestPostOffice(matches), true);
          setPincodeError(undefined);
        } else {
          unlockLocationFields();
          setPincodeError(C.LOCATION_LOOKUP_FAILED);
        }
      });
    } else {
      setSuggestions([]);
    }
  };

  const handleCityChange = (value: string) => {
    setCity(value);
    if (applyingLocation) return;
    if (value.trim().length >= 3) {
      setSuggestions(searchPlaces(value));
    } else {
      setSuggestions([]);
    }
  };

  /* ---------------- Services ---------------- */
  const openServicePicker = () => {
    setServicePickerKey((k) => k + 1);
    setServicePickerOpen(true);
  };

  const commitServices = (draft: string[]) => {
    setSelectedServices(draft);
    if (draft.includes("other")) {
      setCustomServiceValue("");
      setCustomServiceOpen(true);
    }
  };

  const addCustomService = () => {
    const slug = customServiceSlug(customServiceValue);
    if (slug && !selectedServices.includes(slug)) {
      setSelectedServices((prev) => [...prev, slug]);
    }
    setCustomServiceOpen(false);
  };

  const linkCount = (portfolioUrl.trim() ? 1 : 0) + extraLinks.length;

  const addLink = () => {
    if (linkCount >= 3) {
      toast({ title: C.REGISTER_MAX_LINKS, variant: "warning" });
      return;
    }
    setExtraLinks((prev) => [...prev, ""]);
  };

  const updateLink = (index: number, value: string) => {
    setExtraLinks((prev) => prev.map((link, i) => (i === index ? value : link)));
  };

  const removeLink = (index: number) => {
    setExtraLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const stepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="flex flex-col gap-3">
            <RoleOption
              title={C.REGISTER_ROLE_CLIENT}
              subtitle="Book photographers and manage your events"
              icon="📅"
              selected={!isTakerMode}
              onClick={() => setIsTakerMode(false)}
            />
            <RoleOption
              title={C.REGISTER_ROLE_CREATOR}
              subtitle="Offer your work and grow your studio"
              icon="📷"
              selected={isTakerMode}
              onClick={() => setIsTakerMode(true)}
            />
            <p className="mt-1 text-center text-sm text-surface-500 dark:text-dark-surface-600">{C.REGISTER_ROLE_FOOTER}</p>
          </div>
        );
      case 2:
        return (
          <div className="flex flex-col gap-4">
            <Input name="full-name" label={C.FULL_NAME} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
            <div className="flex flex-col gap-3">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Input
                    name="phone"
                    label={C.PHONE_NUMBER}
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    error={phoneError}
                    disabled={phoneStage !== "idle"}
                    onChange={(e) => handlePhoneChange(e.target.value.replace(/\D/g, ""))}
                  />
                </div>
                <Button
                  type="button"
                  variant={phoneStage === "verified" ? "primary" : "tonal"}
                  size="md"
                  className="w-32"
                  loading={phoneSending}
                  disabled={phoneStage === "verified"}
                  onClick={sendPhoneOtp}
                >
                  {phoneStage === "verified" ? C.VERIFIED : phoneStage === "pending" ? C.REENTER : C.VERIFY}
                </Button>
              </div>
              {phoneStage !== "idle" && (
                <div className="flex flex-col gap-2 rounded-xl bg-surface-100/70 p-3 dark:bg-dark-surface-100/70">
                  <Input
                    name="phone-otp"
                    label={C.PHONE_OTP_HINT}
                    placeholder="••••••"
                    inputMode="numeric"
                    maxLength={6}
                    value={phoneOtp}
                    error={phoneOtpError}
                    hint={C.DEMO_OTP_HINT}
                    disabled={phoneStage === "verified" || phoneVerifying}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, "");
                      setPhoneOtp(value);
                      setPhoneOtpError(undefined);
                      if (value.length === 6) verifyPhoneOtp(value);
                    }}
                  />
                  {phoneTimerLabel && (
                    <p className={cn("text-xs", phoneExpired ? "font-semibold text-booked" : "text-surface-500 dark:text-dark-surface-600")}>
                      {phoneTimerLabel}
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <Input
                    name="email"
                    label={C.EMAIL_ADDRESS}
                    type="email"
                    value={email}
                    error={emailError}
                    disabled={emailStage !== "idle"}
                    autoComplete="email"
                    onChange={(e) => handleEmailChange(e.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  variant={emailStage === "verified" ? "primary" : "tonal"}
                  size="md"
                  className="w-32"
                  loading={emailSending}
                  disabled={emailStage === "verified"}
                  onClick={sendEmailOtp}
                >
                  {emailStage === "verified" ? C.VERIFIED : emailStage === "pending" ? C.REENTER : C.VERIFY}
                </Button>
              </div>
              {emailStage !== "idle" && (
                <div className="flex flex-col gap-2 rounded-xl bg-surface-100/70 p-3 dark:bg-dark-surface-100/70">
                  <Input
                    name="email-otp"
                    label={C.EMAIL_OTP_HINT}
                    placeholder="••••••"
                    inputMode="numeric"
                    maxLength={6}
                    value={emailOtp}
                    error={emailOtpError}
                    hint={C.DEMO_OTP_HINT}
                    disabled={emailStage === "verified" || emailVerifying}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, "");
                      setEmailOtp(value);
                      setEmailOtpError(undefined);
                      if (value.length === 6) verifyEmailOtp(value);
                    }}
                  />
                  {emailTimerLabel && (
                    <p className={cn("text-xs", emailExpired ? "font-semibold text-booked" : "text-surface-500 dark:text-dark-surface-600")}>
                      {emailTimerLabel}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      case 3:
        return (
          <div className="flex flex-col gap-4">
            <PasswordField
              name="password"
              label={C.PASSWORD}
              value={password}
              error={passError}
              autoComplete="new-password"
              onChange={(e) => {
                setPassword(e.target.value);
                setPassError(undefined);
              }}
            />
            <PasswordField
              name="confirm-password"
              label={C.CONFIRM_PASSWORD}
              value={confirmPassword}
              error={confirmPassError}
              autoComplete="new-password"
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setConfirmPassError(undefined);
              }}
            />
            <p className="text-xs text-surface-500 dark:text-dark-surface-600">{C.REGISTER_SECURITY_FOOTER}</p>
          </div>
        );
      case 4:
        return (
          <div className="flex flex-col gap-4">
            <Input
              name="pincode"
              label={C.REGISTER_PINCODE_REQUIRED}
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
                    onClick={() => applyPostOffice(po, po.pincode.length > 0)}
                    className="rounded-full border border-outline-variant bg-surface-100 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-brand-orange hover:text-brand-orange dark:border-dark-surface-300 dark:bg-dark-surface-100"
                  >
                    {locationChipText(po)}
                  </button>
                ))}
              </div>
            )}
            <Input name="area" label={C.REGISTER_AREA_REQUIRED} value={area} onChange={(e) => setArea(e.target.value)} disabled={lookupBusy} />
            <Input name="city" label={C.REGISTER_CITY_REQUIRED} value={city} onChange={(e) => handleCityChange(e.target.value)} disabled={lookupBusy} />
            <Input name="state" label={C.REGISTER_STATE_REQUIRED} value={state} onChange={(e) => setState(e.target.value)} disabled={lookupBusy} />
          </div>
        );
      case 5:
        return (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">{C.REGISTER_SERVICE_TYPES_HINT}</label>
              <button
                type="button"
                onClick={openServicePicker}
                className="flex h-10 w-full items-center justify-between rounded-xl border border-outline-variant bg-surface-0 px-3 text-left text-sm text-foreground transition-colors focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/25 focus:outline-none dark:border-dark-surface-300 dark:bg-dark-surface-0"
              >
                <span className="truncate">{serviceSummary(selectedServices)}</span>
                <svg className="size-4 shrink-0 text-surface-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
            <Input
              name="years-exp"
              label={C.REGISTER_YEARS_EXP_HINT}
              inputMode="numeric"
              value={yearsExp}
              placeholder="e.g. 5"
              onChange={(e) => setYearsExp(e.target.value.replace(/\D/g, ""))}
            />
            <Input name="languages" label={C.REGISTER_LANGUAGES_HINT} value={languages} placeholder="e.g. English, Hindi" onChange={(e) => setLanguages(e.target.value)} />
            <Input name="portfolio-url" label={C.PORTFOLIO_URL} type="url" value={portfolioUrl} placeholder="https://..." onChange={(e) => setPortfolioUrl(e.target.value)} />
            {extraLinks.map((link, index) => (
              <div key={index} className="flex items-end gap-2">
                <div className="flex-1">
                  <Input name={`extra-link-${index}`} label={`Link ${index + 2}`} type="url" value={link} placeholder="https://..." onChange={(e) => updateLink(index, e.target.value)} />
                </div>
                <Button type="button" variant="ghost" size="icon" className="mb-1" aria-label="Remove link" onClick={() => removeLink(index)}>
                  <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                    <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" />
                  </svg>
                </Button>
              </div>
            ))}
            <Button type="button" variant="ghost" size="sm" className="w-fit" onClick={addLink}>
              <span className="mr-1 text-base leading-none">+</span>
              {C.ADD_ANOTHER_LINK}
            </Button>
          </div>
        );
      default:
        return null;
    }
  };

  const stepTitles: Record<number, [string, string]> = {
    1: [C.REGISTER_STEP_ROLE_TITLE, C.REGISTER_STEP_ROLE_DESC],
    2: [C.REGISTER_STEP_CONTACT_TITLE, C.REGISTER_STEP_CONTACT_DESC],
    3: [C.REGISTER_STEP_SECURITY_TITLE, C.REGISTER_STEP_SECURITY_DESC],
    4: [C.REGISTER_STEP_LOCATION_TITLE, C.REGISTER_STEP_LOCATION_DESC],
    5: [C.REGISTER_STEP_SERVICE_TITLE, C.REGISTER_STEP_SERVICE_DESC],
  };
  const [stepTitle, stepDesc] = stepTitles[currentStep] ?? ["", ""];

  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-8 pb-16 sm:px-0">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{C.REGISTER_FLOW_TITLE}</h1>
          <p className="mt-1 text-sm text-surface-500 dark:text-dark-surface-600">{C.REGISTER_FLOW_SUBTITLE}</p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={() => { setLangKey((k) => k + 1); setLangOpen(true); }}>
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z" />
          </svg>
          {C.AUTH_LANGUAGE_BUTTON}
        </Button>
      </div>

      <Card className="p-6 shadow-card-hover">
        <div className="mb-4">
          <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-100 dark:bg-dark-surface-100">
            <div
              className="h-full rounded-full bg-brand-orange transition-all duration-300"
              style={{ width: `${(currentStep * 100) / maxSteps}%` }}
            />
          </div>
          <p className="text-xs font-semibold text-brand-orange">{stepCounter(currentStep, maxSteps)}</p>
          <h2 className="mt-2 text-lg font-bold text-foreground">{stepTitle}</h2>
          <p className="mt-0.5 text-sm text-surface-500 dark:text-dark-surface-600">{stepDesc}</p>
        </div>

        {stepContent()}

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-outline-variant pt-5 dark:border-dark-surface-200">
          <Button
            type="button"
            variant="outline"
            className="w-28"
            disabled={currentStep === 1}
            onClick={() => setCurrentStep((s) => Math.max(1, s - 1))}
          >
            {C.BACK}
          </Button>
          <Button type="button" size="lg" className="min-w-40" loading={submitting} onClick={moveNext}>
            {isLastStep ? C.REGISTER : C.NEXT}
          </Button>
        </div>
      </Card>

      <p className="mt-5 text-center text-sm text-surface-500 dark:text-dark-surface-600">
        <Link href="/login" className="font-bold text-brand-orange hover:underline">
          {C.ALREADY_HAVE_ACCOUNT}
        </Link>
      </p>

      {/* Service picker */}
      <ServicePickerDialog
        key={`service-picker-${servicePickerKey}`}
        open={servicePickerOpen}
        onOpenChange={setServicePickerOpen}
        initial={selectedServices}
        onCommit={commitServices}
      />
      {/* Custom service */}
      <Dialog
        open={customServiceOpen}
        onOpenChange={setCustomServiceOpen}
        title={C.ADD_CUSTOM_SERVICE}
        className="max-w-sm"
        footer={
          <>
            <Button type="button" variant="outline" onClick={() => setCustomServiceOpen(false)}>
              {C.CANCEL}
            </Button>
            <Button type="button" onClick={addCustomService}>
              {C.DONE}
            </Button>
          </>
        }
      >
        <Input
          name="custom-service"
          label={C.SERVICE_OTHER_HINT}
          placeholder={C.SERVICE_OTHER_HINT}
          value={customServiceValue}
          onChange={(e) => setCustomServiceValue(e.target.value)}
        />
      </Dialog>

      <LanguageDialog key={`lang-${langKey}`} open={langOpen} onOpenChange={setLangOpen} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

function RoleOption({
  title,
  subtitle,
  icon,
  selected,
  onClick,
}: {
  title: string;
  subtitle: string;
  icon: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={cn(
        "flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all active:scale-[0.99]",
        selected
          ? "border-brand-orange bg-brand-orange-light/50 dark:bg-brand-orange-dark/10"
          : "border-outline-variant bg-surface-0 hover:border-brand-orange/50 dark:border-dark-surface-200 dark:bg-dark-surface-0",
      )}
    >
      <span
        className={cn(
          "grid size-11 shrink-0 place-items-center rounded-xl text-lg",
          selected ? "bg-brand-orange text-white" : "bg-surface-100 dark:bg-dark-surface-100",
        )}
      >
        {icon}
      </span>
      <span className="flex flex-col">
        <span className={cn("text-sm font-bold", selected ? "text-brand-orange-dark dark:text-brand-orange" : "text-foreground")}>{title}</span>
        <span className="text-xs text-surface-500 dark:text-dark-surface-600">{subtitle}</span>
      </span>
      <span
        className={cn(
          "ml-auto grid size-5 shrink-0 place-items-center rounded-full border-2",
          selected ? "border-brand-orange bg-brand-orange text-white" : "border-surface-400",
        )}
        aria-hidden
      >
        {selected && (
          <svg className="size-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </span>
    </button>
  );
}
