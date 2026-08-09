"use client";

import * as React from "react";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  takerName: string;
  onSubmit: (reason: string, details: string) => void;
}

export function ReportDialog({ open, onOpenChange, takerName, onSubmit }: ReportDialogProps) {
  const [reason, setReason] = React.useState("");
  const [details, setDetails] = React.useState("");
  const [error, setError] = React.useState("");

  const submit = () => {
    if (!reason.trim()) {
      setError("Please enter a reason");
      return;
    }
    onSubmit(reason.trim(), details.trim());
    setReason("");
    setDetails("");
    setError("");
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Report ${takerName}`}
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={submit}>Submit</Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input
          label="Reason"
          placeholder="Why are you reporting this creator?"
          value={reason}
          error={error}
          onChange={(e) => {
            setReason(e.target.value);
            if (error) setError("");
          }}
        />
        <Textarea
          label="Details (optional)"
          placeholder="Add more detail about the issue…"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
        />
      </div>
    </Dialog>
  );
}
