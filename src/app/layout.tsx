import type { Metadata, Viewport } from "next";

import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import "./studio.css";

import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { AccountProvider } from "@/components/account/account-provider";
import { ToastProvider } from "@/components/ui/toast";
import { siteConfig } from "@/lib/site";

const title = "SolveSphere — Every problem deserves a better solution.";

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: title,
    template: "%s · SolveSphere",
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: [
    "problem solving",
    "software recommendations",
    "product discovery",
    "community answers",
    "SolveSphere",
  ],
  authors: [{ name: siteConfig.name }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    siteName: siteConfig.name,
    title,
    description: siteConfig.description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description: siteConfig.description,
  },
};

export const viewport: Viewport = {
  themeColor: "#111113",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">
        <ToastProvider>
          <AccountProvider>
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
            >
              Skip to content
            </a>
            <Navbar />
            <main id="main-content" className="flex min-h-[75dvh] flex-col">
              {children}
            </main>
            <Footer />
          </AccountProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
