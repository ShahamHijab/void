import type { Metadata } from "next";
import "./globals.css";
import { SiteShell } from "@/components/ui/SiteShell";

export const metadata: Metadata = {
  title: "VOID — Beyond the Boundaries of Form",
  description: "An experimental digital fashion house. Collection 001: AFTERFORM.",
  applicationName: "VOID",
  metadataBase: new URL("https://example.com")
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <SiteShell>{children}</SiteShell>
      </body>
    </html>
  );
}
