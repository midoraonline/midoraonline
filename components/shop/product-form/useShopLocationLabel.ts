import { useEffect, useState } from "react";
import { apiShops } from "@/lib/api";
import type { Shop } from "@/lib/api/shops";
import { findPersonalShopId } from "@/lib/shop/contactCheck";

/** The shop being posted to: its display location (listing location fallback) and the shop for the preview card. */
export function useFormShop(shopId?: string) {
  const [label, setLabel] = useState("");
  const [shop, setShop] = useState<Shop | null>(null);
  const [personal, setPersonal] = useState<Shop | null>(null);

  // Posting as yourself: the personal profile decides the preview's WhatsApp button, not the location fallback.
  useEffect(() => {
    if (shopId) return;
    let cancelled = false;
    findPersonalShopId()
      .then((id) => (id ? apiShops.getShop(id) : null))
      .then((found) => !cancelled && setPersonal(found ?? null))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [shopId]);

  useEffect(() => {
    if (!shopId) return;
    let cancelled = false;
    apiShops
      .getShop(shopId)
      .then((shop) => {
        if (cancelled || !shop) return;
        setShop(shop);
        const loc = shop.location;
        const next =
          typeof loc === "string"
            ? loc
            : loc && typeof loc === "object"
              ? String((loc as { display?: string; city?: string }).display || (loc as { city?: string }).city || "")
              : "";
        setLabel(next);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [shopId]);
  return { locationLabel: shopId ? label : "", shop: shopId ? shop : personal };
}
