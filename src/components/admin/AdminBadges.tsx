import { Badge } from "@/components/ui/badge";
import {
  BLOG_STATUS_LABELS,
  CUSTOMER_TIER_LABELS,
  DELIVERY_STATUS_LABELS,
} from "@/lib/admin-types";
import { cn } from "@/lib/utils";

const DELIVERY_STYLES: Record<number, string> = {
  0: "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
  1: "border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300",
  2: "border-sky-300 bg-sky-100 text-sky-800 dark:border-sky-500/40 dark:bg-sky-500/15 dark:text-sky-300",
  3: "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300",
  4: "border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300",
  5: "border-zinc-300 bg-zinc-100 text-zinc-700 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-300",
};

const BLOG_STYLES: Record<number, string> = {
  0: "border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-300",
  1: "border-emerald-300 bg-emerald-100 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300",
  2: "border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300",
};

const TIER_STYLES: Record<number, string> = {
  0: "border-orange-300 bg-orange-100 text-orange-800 dark:border-orange-500/40 dark:bg-orange-500/15 dark:text-orange-300",
  1: "border-slate-300 bg-slate-200 text-slate-800 dark:border-slate-500/40 dark:bg-slate-500/20 dark:text-slate-200",
  2: "border-yellow-400 bg-yellow-100 text-yellow-900 dark:border-yellow-500/40 dark:bg-yellow-500/15 dark:text-yellow-300",
};

export function DeliveryStatusBadge({ status }: { status: number }) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", DELIVERY_STYLES[status] ?? DELIVERY_STYLES[0])}
    >
      {DELIVERY_STATUS_LABELS[status] ?? `Status ${status}`}
    </Badge>
  );
}

export function BlogStatusBadge({ status }: { status: number }) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", BLOG_STYLES[status] ?? BLOG_STYLES[0])}
    >
      {BLOG_STATUS_LABELS[status] ?? `Status ${status}`}
    </Badge>
  );
}

export function CustomerTierBadge({ tier }: { tier: number }) {
  return (
    <Badge
      variant="outline"
      className={cn("font-medium", TIER_STYLES[tier] ?? TIER_STYLES[0])}
    >
      {CUSTOMER_TIER_LABELS[tier] ?? "Bronze"}
    </Badge>
  );
}
