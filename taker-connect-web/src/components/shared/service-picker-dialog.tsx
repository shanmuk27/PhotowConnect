"use client";

import * as React from "react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { SERVICES } from "@/lib/data/services";
import * as C from "@/lib/auth/copy";

export function ServicePickerDialog({
  open,
  onOpenChange,
  initial,
  onCommit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial: string[];
  onCommit: (draft: string[]) => void;
}) {
  const [query, setQuery] = React.useState("");
  const [draft, setDraft] = React.useState<string[]>(initial);

  const filtered = SERVICES.filter((s) => s.label.toLowerCase().includes(query.trim().toLowerCase()));

  const toggle = (key: string) => {
    setDraft((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={C.SELECT_SERVICES}
      description={C.REGISTER_STEP_SERVICE_DESC}
      className="max-w-lg"
      footer={
        <>
          <Button type="button" variant="ghost" onClick={() => setDraft([])}>
            {C.RESET_FILTERS}
          </Button>
          <Button type="button" onClick={() => onCommit(draft)}>
            {C.DONE}
          </Button>
        </>
      }
    >
      <Input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={C.SERVICE_PICKER_SEARCH_HINT}
        aria-label={C.SERVICE_PICKER_SEARCH_HINT}
      />
      <div className="mt-4 flex flex-wrap gap-2">
        {filtered.map((service) => (
          <Chip key={service.key} selected={draft.includes(service.key)} onClick={() => toggle(service.key)}>
            <span className="text-xs opacity-70">{service.icon}</span>
            {service.label}
          </Chip>
        ))}
        {filtered.length === 0 && (
          <p className="w-full py-6 text-center text-sm text-surface-500 dark:text-dark-surface-600">
            No services found
          </p>
        )}
      </div>
    </Dialog>
  );
}
