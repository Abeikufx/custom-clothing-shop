import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Fraunces, Geist_Mono, Outfit } from "next/font/google";
import { StorefrontWidgets } from "@/app/components/storefront-widgets";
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
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${fraunces.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col pb-24 font-sans antialiased sm:pb-8">
        {children}
        <StorefrontWidgets />
      </body>
    </html>
  );
}
