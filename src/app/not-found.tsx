import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { HelpCircle, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <Card className="max-w-[480px] w-full p-8 text-center space-y-6 bg-white border border-[#E2E8F0] rounded-2xl shadow-sm">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#EFF6FF] text-[#2563EB] mx-auto">
          <HelpCircle className="h-8 w-8" />
        </div>

        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
            404 - Page Not Found
          </span>
          <h1 className="text-2xl font-bold text-[#0F2A5C] mt-1">
            We couldn&apos;t find that page
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] mt-2">
            The page you are looking for might have been moved, renamed, or is temporarily unavailable.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link href="/" className="w-full sm:w-auto">
            <Button variant="primary" className="w-full flex items-center justify-center gap-2">
              <Home className="h-4 w-4" />
              <span>Back to Home</span>
            </Button>
          </Link>
          <Link href="/marketplace" className="w-full sm:w-auto">
            <Button variant="secondary" className="w-full flex items-center justify-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              <span>Browse Quizzes</span>
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
