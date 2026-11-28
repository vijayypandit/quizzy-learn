"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { logger } from "@/lib/logger";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    logger.traceError("UI:ErrorBoundary", "Unhandled route error caught by error.tsx", error, {
      extra: { digest: error.digest },
    });
  }, [error]);

  return (
    <div className="mx-auto max-w-[520px] px-4 py-20 text-center">
      <Card className="p-8 space-y-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 dark:bg-red-950/40 text-red-600 mx-auto">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="text-xl font-bold text-[#0F2A5C] dark:text-[#FAFAFA]">
          Something went wrong
        </h2>
        <p className="text-sm text-[#475569] dark:text-[#A1A1AA]">
          {error.message || "An unexpected error occurred. The trace has been logged."}
        </p>
        {error.digest && (
          <p className="text-[11px] font-mono text-[#64748B]">Trace Digest: {error.digest}</p>
        )}
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button onClick={reset}>Try Again</Button>
          <Link href="/">
            <Button variant="outline">Go Home</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
