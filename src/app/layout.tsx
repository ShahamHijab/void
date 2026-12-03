import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VOID — Form Beyond Form",
  description:
    "An experimental fashion house. A procedural 3D mannequin, liquid chrome, sculptural fabric and a cinematic runway — with a full accessible alternative.",
  keywords: ["VOID", "fashion", "digital couture", "3D", "liquid chrome", "runway"],
};

export const viewport: Viewport = {
  themeColor: "#07070a",
  width: "device-width",
  initialScale: 1,
  colorScheme: "dark",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Instrument+Serif:ital@0;1&family=Manrope:wght@300;400;500;600;700&family=Syne:wght@500;600;700;800&display=swap"
        />
      </head>
      <body>
        {children}
        <noscript>
          <p style={{ position: "fixed", bottom: 0, left: 0, right: 0, padding: 16, background: "#ece9e4", color: "#07070a", zIndex: 999, textAlign: "center" }}>
            VOID’s 3D experience needs JavaScript. The text content remains readable.
          </p>
        </noscript>
      </body>
    </html>
  );
}
