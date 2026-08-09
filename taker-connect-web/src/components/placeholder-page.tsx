import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

interface PlaceholderPageProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
}

export function PlaceholderPage({ title, description, icon }: PlaceholderPageProps) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <EmptyState
        icon={
          icon ?? (
            <svg className="size-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
              <rect x="4" y="4" width="16" height="16" rx="3" />
              <path d="M9 9h.01M15 9h.01M8 15h8" strokeLinecap="round" />
            </svg>
          )
        }
        title={title}
        description={`${description} This screen is part of an upcoming milestone.`}
        action={
          <Button variant="outline" asChild>
            <Link href="/">Back home</Link>
          </Button>
        }
      />
    </div>
  );
}
