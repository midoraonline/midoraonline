"use client";

import AgentTour, { type TourStep } from "@/components/agent/AgentTour";

const STEPS: TourStep[] = [
  {
    target: "post",
    pose: "pointing-right",
    title: "Sell something? Post it here",
    body: "Tap Post to add a product, service or job. It's free. Add photos, a price and your area.",
  },
  {
    target: "open-shop",
    pose: "vendor-onboard",
    title: "Open a shop for your business",
    body: "A shop gives you one page for all your listings, a link to share on WhatsApp and stats on who's looking.",
  },
  {
    target: "filters",
    pose: "thinking",
    title: "Find what you need faster",
    body: "Use Filters to choose a price, your area, verified sellers or only services and jobs.",
  },
];

/** Shown once per browser on the home feed. */
export default function HomeAgentTour() {
  return <AgentTour id="home-v1" steps={STEPS} />;
}
