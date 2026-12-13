import type { Metadata, Viewport } from "next";
import { Fraunces, IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { NextSSRPlugin } from "@uploadthing/react/next-ssr-plugin";
import { extractRouterConfig } from "uploadthing/server";
import { ourFileRouter } from "@/app/api/uploadthing/core";
import AppStateProvider from "@/components/providers/AppStateProvider";
import AppToaster from "@/components/providers/AppToaster";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { AuthProvider } from "@/lib/auth/AuthContext";
import MerchantPresenceHeartbeat from "@/components/MerchantPresenceHeartbeat";
import PresenceTracker from "@/components/PresenceTracker";
import PushSubscriptionSync from "@/components/chat/PushSubscriptionSync";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v13-appRouter";
import { AnalyticsProvider } from "@/providers/analyticsProvider";
import MaintenanceNotice from "@/components/MaintenanceNotice";
import { BRAND_NAME } from "@/lib/brand";
import JsonLd from "@/lib/seo/JsonLd";
import { organizationSchema, websiteSchema } from "@/lib/seo/schema";
import { SITE } from "@/lib/seo/site";
import "./globals.css";

// Runs in <head> before hydration so the correct theme class is on <html>
// before first paint — avoids a light-to-dark flash for users who prefer dark.
const themeInitScript = `(function(){try{var s=localStorage.getItem('midora-theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;var t=s==='dark'||s==='light'?s:(d?'dark':'light');if(t==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`;

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

const SITE_TITLE = `${BRAND_NAME}: buy, sell and find work in Uganda`;
const SITE_DESCRIPTION =
  "Buy and sell in Uganda. Find products, services, jobs and opportunities near you, and chat with sellers on WhatsApp. Open your shop on Midora Online.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: SITE_TITLE, template: `%s | ${BRAND_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: BRAND_NAME,
  keywords: ["midora", "uganda", "kampala", "marketplace", "buy and sell", "online shopping",
    "shops", "products", "services", "jobs", "opportunities", "whatsapp",],
  authors: [{ name: BRAND_NAME, url: SITE }],
  creator: BRAND_NAME,
  publisher: BRAND_NAME,
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: SITE,
    siteName: BRAND_NAME,
    locale: "en_UG",
    type: "website",
    images: [{ url: "/logo.png", alt: BRAND_NAME }],
  },
  twitter: { card: "summary", title: SITE_TITLE, description: SITE_DESCRIPTION, images: ["/logo.png"] },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } : undefined,
  },
};


export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-UG" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0"
          rel="stylesheet"
        />
      </head>
      <body
        className={`${plusJakarta.variable} ${fraunces.variable} ${ibmPlexMono.variable} font-sans antialiased bg-background text-foreground`}
      >
        <JsonLd data={[organizationSchema(), websiteSchema()]} />
        <NextSSRPlugin routerConfig={extractRouterConfig(ourFileRouter)} />
        <AppRouterCacheProvider>
          <ThemeProvider>
            <AppStateProvider>
              <AuthProvider>
                <AnalyticsProvider>
                  <MaintenanceNotice />
                  <MerchantPresenceHeartbeat />
                  <PresenceTracker />
                  <PushSubscriptionSync />
                  {children}
                </AnalyticsProvider>
              </AuthProvider>
            </AppStateProvider>
          </ThemeProvider>
        </AppRouterCacheProvider>
        <AppToaster />
      </body>
    </html>
  );
}
