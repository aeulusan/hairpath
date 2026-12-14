import SiteFooter from "@/components/SiteFooter";
import { BRAND } from "@/config/brand";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

// No canonical here: child pages inherit `alternates`, so a root-level one
// would point every page that lacks its own at "/". Each page sets its own.
export const metadata: Metadata = {
  metadataBase: new URL("https://www.hairpath.io"),
  title: `${BRAND.name} — Free AI Hair Loss Assessment`,
  description:
    "Take a few guided photos and get an honest, educational AI estimate of your hair loss stage, graft range, and options — free, about two minutes, no account.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} bg-[#fafaf8] text-zinc-900 antialiased`}
      >
        {children}
        <SiteFooter />
        <Analytics />
      </body>
    </html>
  );
}
