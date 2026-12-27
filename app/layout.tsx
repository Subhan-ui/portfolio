import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import SmoothScroll from "@/components/SmoothScroll";
import Toast from "@/components/Toast";
import { profile } from "@/lib/content";
import { SKY } from "@/lib/look";
import "./globals.css";

const font = localFont({ src: "./fonts/anek-latin.woff2", weight: "400 700", declarations: [{ prop: "font-stretch", value: "100% 125%" }], variable: "--font", display: "swap" });
const title = `${profile.name}, ${profile.role}`;

export const metadata: Metadata = {
  metadataBase: new URL(profile.site),
  title,
  description: profile.description,
  authors: [{ name: profile.name, url: profile.site }],
  openGraph: { type: "profile", siteName: profile.name, url: "/", title, description: profile.description },
  // Needed only while the site has no domain of its own. See "Get found" in the README.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: SKY };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={font.variable}>
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        {children}
        <Toast />
        <SmoothScroll />
      </body>
    </html>
  );
}
