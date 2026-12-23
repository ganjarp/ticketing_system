"use client";

import { startTransition, useEffect, useState } from "react";
import { formatDateTime, formatRelativeTime } from "@/src/lib/constants";

export function RelativeTime({ isoDate }: { isoDate: string }) {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    const update = () => {
      startTransition(() => {
        setLabel(formatRelativeTime(isoDate));
      });
    };
    update();
    const id = window.setInterval(update, 60_000);
    return () => window.clearInterval(id);
  }, [isoDate]);

  return (
    <span title={formatDateTime(isoDate)} suppressHydrationWarning>
      {label ?? formatDateTime(isoDate)}
    </span>
  );
}
