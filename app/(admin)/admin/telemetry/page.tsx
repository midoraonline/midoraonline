import type { Metadata } from "next";

import TelemetryClient from "./TelemetryClient";

export const metadata: Metadata = {
  title: "API health · Midora Admin",
  description: "How fast the API answers, what is failing, and how the database and outside services are doing.",
};

export const dynamic = "force-dynamic";

export default function AdminTelemetryPage() {
  return <TelemetryClient />;
}
