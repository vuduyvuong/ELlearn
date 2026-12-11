import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";
import {
  DEFAULT_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
} from "@/lib/site-config";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "luyện thi IELTS",
    "IELTS Foundation đến Band 8.0",
    "44 âm IPA",
    "Phrasal Verbs IELTS",
    "Flashcard FSRS tiếng Anh",
    "ELlearn IELTS",
    "Gia sư IELTS AI",
  ],
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/ellearn-icon.svg",
    apple: "/icons/ellearn-icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1b365d",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="h-full antialiased">
      <body className="min-h-full bg-[#f7f4ec] text-[#162032]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
