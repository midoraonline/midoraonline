"use client";

import AgentChatLauncher from "./agent/AgentChatLauncher";
import ShopChat from "./shopChat";

export default function ShopChatWidget({
  shopId,
  shopName,
}: {
  shopId: string;
  shopName: string;
}) {
  return (
    <AgentChatLauncher
      positionClassName="fab-above-bottom-nav"
      launcherLabel={`Ask ${shopName}`}
      title={`Ask ${shopName}`}
      subtitle="AI shop assistant · Online"
      welcomeKey={`agent_welcome:shop:${shopId}`}
      greeting={{
        title: `Welcome to ${shopName}! 👋`,
        body: "I'm the shop assistant. Ask me about prices, stock or delivery any time — I'll wait right here in the corner.",
      }}
    >
      <ShopChat shopId={shopId} shopName={shopName} />
    </AgentChatLauncher>
  );
}
