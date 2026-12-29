import React from "react";
import type { Metadata, Viewport } from "next";
import { Google_Sans_Flex } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { AuthProvider } from "@/context/auth-context";
import { BookmarksProvider } from "@/context/bookmarks-context";
import { DetailsProvider } from "@/context/details-context";
import { SnackbarProvider } from "@/context/snackbar-context";
import { siteUrl } from "@/lib/env";
import { QueryProvider } from "@/components/providers/query-provider";

const googleSans = Google_Sans_Flex({
  variable: "--font-google-sans",
  subsets: ["latin"],
  // Rounded letter ends, used by the largest headings
  axes: ["ROND"],
  // Next.js has no size data for this font yet and warns on every request without this
  adjustFontFallback: false,
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#131314' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    template: '%s | Trove',
    default: 'Trove - A Curated Collection of AI Tools',
  },
  description: "Discover the best AI tools available on the internet. A hand-picked list of AI tools across various categories including chatbots, image generation, productivity, and more.",
  keywords: ["AI tools", "artificial intelligence", "machine learning", "chatbots", "image generation", "productivity", "AI handbook", "AI directory"],
  authors: [{ name: "Trove Team" }],
  creator: "Trove",
  publisher: "Trove",
  applicationName: "Trove",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    title: "Trove - A Curated Collection of AI Tools",
    description: "Discover the best AI tools available on the internet. A hand-picked list of AI tools across various categories.",
    siteName: "Trove",
  },
  twitter: {
    card: "summary",
    title: "Trove - A Curated Collection of AI Tools",
    description: "Discover the best AI tools available on the internet. A hand-picked list of AI tools across various categories.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  manifest: '/manifest.json',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body
        className={`${googleSans.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        {/* Add a script to prevent theme flashing */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                // Initial theme setup to prevent flash
                document.documentElement.classList.add('dark');

                // Check for stored theme preference
                const storedTheme = localStorage.getItem('theme');
                if (storedTheme) {
                  document.documentElement.classList.remove('dark', 'light');
                  document.documentElement.classList.add(storedTheme);
                } else {
                  // Check system preference
                  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  document.documentElement.classList.remove('dark', 'light');
                  document.documentElement.classList.add(prefersDark ? 'dark' : 'light');
                }
              })();
            `,
          }}
        />
        <QueryProvider>
          <SnackbarProvider>
            <AuthProvider>
              <BookmarksProvider>
                <DetailsProvider>
                  <AppShell>{children}</AppShell>
                </DetailsProvider>
              </BookmarksProvider>
            </AuthProvider>
          </SnackbarProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
