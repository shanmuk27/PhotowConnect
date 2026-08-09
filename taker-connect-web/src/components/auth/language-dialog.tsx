"use client";

import * as React from "react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import * as C from "@/lib/auth/copy";

const LANGUAGES = [
  { code: "system", label: "System default" },
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी (Hindi)" },
  { code: "ta", label: "தமிழ் (Tamil)" },
  { code: "te", label: "తెలుగు (Telugu)" },
  { code: "kn", label: "ಕನ್ನಡ (Kannada)" },
  { code: "ml", label: "മലയാളം (Malayalam)" },
  { code: "mr", label: "मराठी (Marathi)" },
  { code: "gu", label: "ગુજરાતી (Gujarati)" },
  { code: "bn", label: "বাংলা (Bengali)" },
  { code: "pa", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "ur", label: "اردو (Urdu)" },
];

interface LanguageDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LanguageDialog({ open, onOpenChange }: LanguageDialogProps) {
  const { toast } = useToast();
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState("system");

  const filtered = LANGUAGES.filter((l) => l.label.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={C.AUTH_LANGUAGE_BUTTON}
      description={C.LANGUAGE_INDIA_SUPPORT_NOTE}
    >
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={C.LANGUAGE_SEARCH_HINT}
        aria-label={C.LANGUAGE_SEARCH_HINT}
      />
      <ul className="mt-3 flex flex-col gap-1">
        {filtered.map((lang) => (
          <li key={lang.code}>
            <button
              type="button"
              onClick={() => {
                setSelected(lang.code);
                onOpenChange(false);
                toast({ title: C.ACCOUNT_FEATURE_COMING_SOON, variant: "info" });
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors",
                selected === lang.code
                  ? "bg-brand-orange-light font-semibold text-brand-orange-dark dark:bg-brand-orange-dark/20 dark:text-brand-orange"
                  : "text-foreground hover:bg-surface-100 dark:hover:bg-dark-surface-100",
              )}
            >
              <span>{lang.label}</span>
              {selected === lang.code && (
                <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                  <path d="M20 6 9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </button>
          </li>
        ))}
        {filtered.length === 0 && (
          <li className="px-3 py-6 text-center text-sm text-surface-500 dark:text-dark-surface-600">
            No matches
          </li>
        )}
      </ul>
    </Dialog>
  );
}
