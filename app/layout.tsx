import { InboxBell } from "./inbox/inbox-bell";
import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { Fraunces, Geist_Mono, Outfit } from "next/font/google";
import { StorefrontWidgets } from "@/app/components/storefront-widgets";
import { AttributionCapture } from "@/app/components/attribution-capture";
import { ThemeBoot } from "@/app/components/theme-boot";
import { HolidayBanner } from "@/app/components/holiday-banner";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://marsandco.vercel.app"),
  title: {
    default: "MARS & CO.",
    template: "%s | MARS & CO.",
  },
  description:
    "Thoughtful clothing, custom prints, artist merch, and football-inspired styles made in Ghana.",
  openGraph: {
    title: "MARS & CO.",
    description:
      "Thoughtful clothing, custom prints, artist merch, and football-inspired styles made in Ghana.",
    siteName: "MARS & CO.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MARS & CO.",
    description:
      "Thoughtful clothing, custom prints, artist merch, and football-inspired styles made in Ghana.",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "MARS & CO.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0ea5e9",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${fraunces.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans antialiased">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
          Skip to content
        </a>
        <ThemeBoot />
        <AttributionCapture />
        <HolidayBanner />
        <div id="main-content">{children}</div>
        <StorefrontWidgets />
        <InboxBell />
      </body>
    </html>
  );
}
