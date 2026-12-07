import Navbar from "@/components/navbar";
import AnnouncementBar from "@/components/AnnouncementBar";
import Footer from "@/components/footer";
import MidoraInfoChatWidget from "@/components/midoraInfoChatWidget";
import ShopsBrowsePage from "@/components/shop/ShopsBrowsePage";
import { listPublicShopsPage } from "@/lib/api/server";
import { loadShopProductCategoryMap } from "@/lib/productFeed";
import { SHOPS_PAGE_SIZE } from "@/lib/api/shops";

export const revalidate = 60;

export default async function ShopListing() {
  let shops: Awaited<ReturnType<typeof listPublicShopsPage>>["items"] = [];
  let shopProductCategories: Record<string, string[]> = {};
  let hasMore = false;
  let total: number | null = null;

  try {
    const page = await listPublicShopsPage({ page: 1, limit: SHOPS_PAGE_SIZE });
    shops = page.items ?? [];
    hasMore = Boolean(page.has_more ?? shops.length >= SHOPS_PAGE_SIZE);
    total = page.total ?? null;
    shopProductCategories = await loadShopProductCategoryMap(shops.map((s) => s.id));
  } catch (e) {
    console.error("Failed to load shops browse page", e);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Navbar />

      <main className="flex-1">
        <div className="dm-container pt-4 pb-2 sm:pt-5 sm:pb-3 lg:pt-6 lg:pb-4">
          <ShopsBrowsePage
            initialShops={shops}
            initialHasMore={hasMore}
            initialTotal={total}
            shopProductCategories={shopProductCategories}
          />
        </div>
      </main>
      <Footer />
      <MidoraInfoChatWidget aboveBottomNav />
    </div>
  );
}
