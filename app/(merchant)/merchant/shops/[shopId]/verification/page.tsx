"use client";

import { useParams } from "next/navigation";

import { AgentState } from "@/components/agent/AgentState";
import ShopVerificationCard from "@/components/shop/ShopVerificationCard";

export default function MerchantVerificationPage() {
  const params = useParams();
  const shopId = typeof params.shopId === "string" ? params.shopId : "";

  return (
    <div>
      <AgentState
        kind="verify"
        layout="row"
        title="What you need to verify your ID"
        message="Your national ID (front and back), or a passport or driving permit, and a clear selfie holding it. Add them under ID verified, then tap “Save and ask for review”. We check it in about 1 working day."
        className="mb-6 max-w-2xl"
      />

      <ShopVerificationCard shopId={shopId} />
    </div>
  );
}
