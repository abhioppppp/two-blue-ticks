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
      <body>{children}</body>
    </html>
  );
}
