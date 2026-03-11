// ============================================
// ShipSafe — Root Layout
// ============================================

import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "ShipSafe — From Vibe Code to Production",
  description:
    "Your AI-generated app isn't safe for production. We scan, fix, and ship it.",
  openGraph: {
    title: "ShipSafe",
    description: "From vibe code to production in one click.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className="min-h-screen antialiased"
        style={{
          background: "#08080D",
          color: "#E8E8ED",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
