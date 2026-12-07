"use client";

import Navbar from "@/components/navbar";
import AnnouncementBar from "@/components/AnnouncementBar";
import Footer from "@/components/footer";
import ShopsBrowseSkeleton from "@/components/skeletons/ShopsBrowseSkeleton";

export default function ShopsDirectoryLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <AnnouncementBar />
      <Navbar />

      <main className="flex-1">
        <div className="dm-container py-5 sm:py-8 lg:py-10">
          <ShopsBrowseSkeleton />
        </div>
      </main>

      <Footer />
    </div>
  );
}
