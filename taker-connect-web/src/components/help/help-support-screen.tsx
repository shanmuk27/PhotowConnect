"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/components/auth-provider";
import { useToast } from "@/components/ui/toast";
import * as C from "@/lib/notifications/copy";
import { getHelpTickets, submitHelpTicket, type HelpTicket } from "@/lib/help/demo-tickets";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatTicketDate(createdAt: string): string {
  const d = new Date(createdAt);
  if (Number.isNaN(d.getTime())) return createdAt;
  const day = String(d.getDate()).padStart(2, "0");
  const month = MONTHS[d.getMonth()];
  let hours = d.getHours();
  const meridiem = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${month} ${day}, ${d.getFullYear()} - ${hours}:${minutes} ${meridiem}`;
}

export function HelpSupportScreen() {
  const { toast } = useToast();
  const { isAuthenticated, user } = useAuth();
  const identityId = isAuthenticated && user ? user.id : 0;

  const [tickets, setTickets] = React.useState<HelpTicket[]>(() => getHelpTickets(identityId));
  const [problem, setProblem] = React.useState("");
  const [error, setError] = React.useState<string | undefined>();
  const [sending, setSending] = React.useState(false);

  const handleSend = async () => {
    const message = problem.trim();
    if (!message) {
      setError(C.HELP_SUPPORT_PROBLEM_REQUIRED);
      return;
    }
    setError(undefined);
    setSending(true);
    await new Promise<void>((resolve) => setTimeout(resolve, 600));
    submitHelpTicket(identityId, message);
    setTickets(getHelpTickets(identityId));
    setProblem("");
    setSending(false);
    toast({ title: C.HELP_SUPPORT_SENT, variant: "success" });
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-16 sm:px-0">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{C.HELP_SUPPORT}</h1>
        <p className="mt-1.5 text-sm text-surface-500 dark:text-dark-surface-600">{C.HELP_SUPPORT_BODY}</p>
      </div>

      <Card className="p-5">
        <h2 className="text-base font-bold text-foreground">{C.HELP_SUPPORT_SUBJECT}</h2>
        <div className="mt-3">
          <Textarea
            name="help-problem"
            label={C.HELP_SUPPORT_PROBLEM}
            placeholder="What happened?"
            value={problem}
            error={error}
            onChange={(e) => {
              setProblem(e.target.value);
              if (error && e.target.value.trim()) setError(undefined);
            }}
          />
        </div>
        <Button type="button" size="sm" className="mt-4" onClick={handleSend} disabled={sending}>
          {sending ? "Sending…" : C.HELP_SUPPORT_SEND}
        </Button>
      </Card>

      <div className="mt-8">
        <h2 className="mb-2 px-1 text-sm font-bold uppercase tracking-wide text-surface-500 dark:text-dark-surface-600">
          {C.HELP_SUPPORT_PREVIOUS}
        </h2>
        <Card className="divide-y divide-outline-variant overflow-hidden dark:divide-dark-surface-200">
          {tickets.length === 0 && (
            <p className="px-5 py-10 text-center text-sm text-surface-500 dark:text-dark-surface-600">
              {C.HELP_SUPPORT_EMPTY}
            </p>
          )}
          {tickets.map((ticket) => (
            <div key={ticket.id} className="flex items-start justify-between gap-4 px-5 py-4">
              <p className="min-w-0 flex-1 text-sm leading-relaxed text-foreground">{ticket.message}</p>
              <span className="shrink-0 text-xs text-surface-400 dark:text-dark-surface-500">
                {formatTicketDate(ticket.createdAt)}
              </span>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
