import type { Metadata } from "next";
import { EB_Garamond, DM_Sans, JetBrains_Mono, Caveat } from "next/font/google";
import "./globals.css";

const garamond = EB_Garamond({
  variable: "--font-garamond",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const dmsans = DM_Sans({
  variable: "--font-dmsans",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
  weight: ["600"],
});

export const metadata: Metadata = {
  title: "Bubble Chat — Twitch + X + Kick in one feed",
  description:
    "Unified real-time chat aggregator for the Market Bubble show. Twitch, X, and Kick in one feed with source labels. Built for the $10,000 Vibe Code Challenge.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${garamond.variable} ${dmsans.variable} ${jetbrains.variable} ${caveat.variable} h-full antialiased`}
    >
      <body className="h-full">{children}</body>
    </html>
  );
}
