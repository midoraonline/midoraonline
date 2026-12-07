import Navbar from "@/components/navbar";
import AnnouncementBar from "@/components/AnnouncementBar";
import Footer from "@/components/footer";
import MidoraInfoChatWidget from "@/components/midoraInfoChatWidget";
import BottomNav from "@/components/BottomNav";
import VerifyReminder from "@/components/VerifyReminder";

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen flex flex-col">
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1 pb-[calc(var(--bottom-nav-clearance)+2.75rem)] lg:pb-0">
        <div className="dm-container pt-4 pb-2 sm:pt-5 sm:pb-3 lg:pt-6 lg:pb-4">
          <VerifyReminder />
          {children}
        </div>
      </main>
      <Footer />
      <BottomNav />
      <MidoraInfoChatWidget aboveBottomNav />
    </div>
  );
}
