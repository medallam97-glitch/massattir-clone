import type { Metadata } from "next";
import { Amiri, Cormorant_Garamond, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-serif",
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://avocat.2lamarketing.com"
  ),
  title:
    "AvocatPro — Moroccan Legal Intelligence & Cabinet Management SaaS",
  description:
    "AvocatPro : plateforme SaaS d'intelligence juridique marocaine, suivi en direct Mahakim.ma, Bibliothèque juridique synchronisée et gestion de cabinet d'avocat au Maroc.",
  openGraph: {
    title: "AvocatPro — Moroccan Legal Intelligence & Management SaaS",
    description:
      "Intelligence juridique marocaine, synchronisation Mahakim.ma et gestion de cabinet pour avocats et professionnels du droit au Maroc.",
    url: "https://avocat.2lamarketing.com",
    siteName: "AvocatPro",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      dir="ltr"
      className={`${inter.variable} ${cormorant.variable} ${amiri.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
