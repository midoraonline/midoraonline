"use client";

import Link from "next/link";
import LeaveLinks from "@/components/LeaveLinks";
import { AgentState } from "@/components/agent/AgentState";

export default function Error({
  reset,
}: {
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-background text-foreground">
      <div className="text-center max-w-md">
        <AgentState
          kind="error"
          as="h1"
          size="lg"
          title={<span className="text-xl">We couldn’t load this page</span>}
          message="Check your data or Wi-Fi, then try again. Or go back to the home page."
        />
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground px-5 py-2.5 text-sm font-medium transition-colors hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-primary/20 bg-transparent px-5 py-2.5 text-sm font-medium transition-colors hover:bg-primary/5 focus:outline-none focus:ring-2 focus:ring-primary/20"
          >
            Back to home
          </Link>
        </div>
        <LeaveLinks className="mt-6" />
      </div>
    </div>
  );
}
