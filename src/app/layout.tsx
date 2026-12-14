import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "مساطير | Massattir — Suivi Mahakim.ma & Gestion de Cabinet",
  description:
    "Plateforme LegalTech marocaine connectée à Mahakim.ma pour le suivi automatisé des dossiers judiciaires, audiences et délais légaux.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:wght@500;600&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen ruled-paper text-[#141c2b] antialiased">
        {children}
      </body>
    </html>
  );
}
