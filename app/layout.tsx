import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SITE } from "@/content/site";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: `${SITE.name}: follow one message from Send to read`,
  description: SITE.description,
  authors: [{ name: SITE.author }],
  robots: { index: true, follow: true },
  referrer: "no-referrer",
  icons: { apple: "/apple-icon.png" },
  metadataBase: new URL("https://two-blue-ticks.vercel.app"),
  openGraph: {
    type: "website",
    title: `${SITE.name}: follow one message from Send to read`,
    description: SITE.description,
    siteName: SITE.name,
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Two Blue Ticks journey overview" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name}: follow one message from Send to read`,
    description: SITE.description,
    images: ["/opengraph-image.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#dfe8f0",
  // Lets the layout see the on-screen keyboard instead of being covered by it (Composer.tsx also follows visualViewport).
  interactiveWidget: "resizes-visual",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontVariables} data-motion="full" suppressHydrationWarning>
      <head>
        <link rel="preload" as="image" href="/poster-desktop.webp" media="(min-width: 768px)" />
        <link rel="preload" as="image" href="/poster-mobile.webp" media="(max-width: 767px)" />
      </head>
      <body>{children}</body>
    </html>
  );
}
