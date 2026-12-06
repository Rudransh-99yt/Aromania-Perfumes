import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { GlobalStoreOverlays } from "@/components/GlobalStoreOverlays";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jakarta",
  display: "swap",
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "https://aromania-perfumes.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "AROMANIA — Essence of Elegance | 25% Extrait de Parfum",
  description:
    "Luxury Extrait de Parfum at 25% oil concentration, built for Indian weather. Explore 50ml signatures and our Discovery Tray with ₹258 bottle credit.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: siteUrl,
    siteName: "AROMANIA",
    title: "AROMANIA — Essence of Elegance | 25% Extrait de Parfum",
    description:
      "25% Oil Concentration • Up to 12-hour longevity. Discover six luxury Extraits and our 10ml Discovery Tray.",
    images: [
      {
        url: "/images/campaigns/og-preview.jpg",
        width: 896,
        height: 1200,
        alt: "AROMANIA — Essence of Elegance Extrait de Parfum",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AROMANIA — Essence of Elegance | 25% Extrait de Parfum",
    description:
      "25% Oil Concentration • Up to 12-hour longevity. Built for Indian weather.",
    images: ["/images/campaigns/og-preview.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#070708",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable} dark`}
    >
      <head>
        <link
          rel="preload"
          as="image"
          href="/images/campaigns/hero-1-black-aura.webp"
          type="image/webp"
          fetchPriority="high"
        />
      </head>
      <body className="min-h-screen bg-[#070708] text-[#F7F3EB] antialiased selection:bg-[#D4AF37]/30 selection:text-[#F3E2B3]">
        <StoreProvider>
          {children}
          <GlobalStoreOverlays />
        </StoreProvider>
      </body>
    </html>
  );
}
