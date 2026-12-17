import Link from "next/link";
import LeaveLinks from "@/components/LeaveLinks";
import { AgentState } from "@/components/agent/AgentState";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 bg-background text-foreground">
      <div className="text-center max-w-md">
        <AgentState
          kind="notFound"
          as="h1"
          size="lg"
          title={<span className="text-xl">Page not found</span>}
          message="This page may have moved, or the link may be wrong. Go back home to keep browsing."
        />
        <p className="mt-2 text-xs font-medium tabular-nums text-foreground/40">Error 404</p>
        <Link
          href="/"
          className="mt-8 inline-flex items-center justify-center rounded-md bg-primary text-primary-foreground px-5 py-2.5 text-sm font-medium transition-colors hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          Back to home
        </Link>
        <LeaveLinks className="mt-6" />
      </div>
    </div>
  );
}
