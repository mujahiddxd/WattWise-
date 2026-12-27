"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, LayoutDashboard } from "lucide-react";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("App route error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12 text-ink-primary">
      <div className="card-brutal-hero w-full max-w-lg overflow-hidden bg-white">
        <div className="flex items-center gap-2 border-b-[3px] border-[#0A0A0A] bg-[#FF4D4D] px-5 py-3">
          <AlertTriangle className="h-5 w-5 text-[#0A0A0A]" />
          <h1 className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
            Something Went Wrong
          </h1>
        </div>
        <div className="space-y-4 p-6">
          <p className="text-sm text-[#404040]">
            WattWise hit an unexpected error rendering this view. Your saved calculation logic is safe — try reloading or returning to the dashboard.
          </p>
          {error?.message && (
            <pre className="overflow-x-auto rounded-lg border-2 border-[#0A0A0A] bg-[#F4F1EA] p-3 font-mono text-xs text-[#0A0A0A]">
              {error.message}
            </pre>
          )}
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={reset}
              className="btn-volt inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
            >
              <RotateCcw className="h-4 w-4" />
              Try Again
            </button>
            <Link
              href="/dashboard"
              className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase"
            >
              <LayoutDashboard className="h-4 w-4" />
              Back to Overview
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
