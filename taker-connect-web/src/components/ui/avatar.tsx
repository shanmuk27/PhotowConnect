import * as React from "react";
import { cn, initials } from "@/lib/utils";

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string | null;
  name?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  status?: "online" | "offline" | "busy";
}

const sizes = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-lg",
  xl: "size-20 text-2xl",
};

export function Avatar({ className, src, name, size = "md", status, ...props }: AvatarProps) {
  return (
    <div className={cn("relative inline-flex shrink-0", className)} {...props}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name ?? "Avatar"}
          className={cn("rounded-full object-cover", sizes[size])}
          referrerPolicy="no-referrer"
        />
      ) : (
        <span
          className={cn(
            "inline-flex items-center justify-center rounded-full bg-brand-orange-light font-semibold text-brand-orange-dark dark:bg-brand-orange-dark/20 dark:text-brand-orange",
            sizes[size],
          )}
          aria-hidden
        >
          {initials(name)}
        </span>
      )}
      {status && (
        <span
          aria-label={status}
          className={cn(
            "absolute bottom-0 right-0 block size-2.5 rounded-full ring-2 ring-surface-0 dark:ring-dark-surface-0",
            status === "online" && "bg-available",
            status === "busy" && "bg-pending",
            status === "offline" && "bg-not-available",
          )}
        />
      )}
    </div>
  );
}
