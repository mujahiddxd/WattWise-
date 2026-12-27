import Link from "next/link";
import { Zap, LayoutDashboard, Home } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-canvas px-4 py-12 text-ink-primary">
      <div className="card-brutal-hero w-full max-w-md overflow-hidden bg-white text-center">
        <div className="flex items-center justify-center gap-2 border-b-[3px] border-[#0A0A0A] bg-[#FACC15] px-5 py-3">
          <Zap className="h-5 w-5 fill-[#0A0A0A] text-[#0A0A0A]" />
          <span className="font-display text-base font-bold uppercase tracking-tight text-[#0A0A0A]">
            404 · Page Not Found
          </span>
        </div>
        <div className="space-y-4 p-6">
          <p className="text-sm text-[#404040]">
            The page you&apos;re looking for doesn&apos;t exist in WattWise.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/"
              className="btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs uppercase"
            >
              <Home className="h-4 w-4" />
              Home
            </Link>
            <Link
              href="/dashboard"
              className="btn-volt inline-flex items-center gap-1.5 px-4 py-2.5 text-xs"
            >
              <LayoutDashboard className="h-4 w-4" />
              Open Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
