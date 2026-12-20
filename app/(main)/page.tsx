import type { Metadata } from "next";
import { Suspense } from "react";
import HomeLanding from "@/components/home/HomeLanding";
import HomeFeedSkeleton from "@/components/skeletons/HomeFeedSkeleton";
import { loadHomeFeed } from "@/lib/productFeed";
import { absoluteUrl, NOINDEX } from "@/lib/seo/site";

/** Search results (`/?q=`) change all the time and copy listing pages, so only plain Home is indexed. */
export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const params = await searchParams;
  const searching = Object.keys(params).length > 0;
  return { alternates: { canonical: absoluteUrl("/") }, ...(searching ? { robots: NOINDEX } : {}) };
}

async function AlgorithmFeed() {
  const feed = await loadHomeFeed();
  return (
    <HomeLanding
      initialProducts={feed.products}
      initialHasMore={feed.hasMore}
      initialCursor={feed.nextCursor}
      initialSponsored={feed.sponsored}
    />
  );
}

export default function Home() {
  return (
    <Suspense fallback={<HomeFeedSkeleton />}>
      <AlgorithmFeed />
    </Suspense>
  );
}
