import React from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { CommandPaletteProvider } from "@/context/command-palette-context";
import { CommandPaletteWrapper } from "@/components/command-palette-wrapper";
import { BookmarksProvider } from "@/context/bookmarks-context";
import { siteUrl } from "@/lib/env";
import { QueryProvider } from "@/components/providers/query-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8f9fc' },
    { media: '(prefers-color-scheme: dark)', color: '#0f0f13' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    template: '%s | Trove',
    default: 'Trove - A Curated Collection of AI Tools',
  },
  description: "Discover the best AI tools available on the internet. A comprehensive handbook for AI tools across various categories including chatbots, image generation, productivity, and more.",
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
    description: "Discover the best AI tools available on the internet. A comprehensive handbook for AI tools across various categories.",
    siteName: "Trove",
  },
  twitter: {
    card: "summary",
    title: "Trove - A Curated Collection of AI Tools",
    description: "Discover the best AI tools available on the internet. A comprehensive handbook for AI tools across various categories.",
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
        <link rel="apple-touch-icon" href="/favicon.svg" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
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
          <BookmarksProvider>
            <CommandPaletteProvider>
              {children}
              <CommandPaletteWrapper />
            </CommandPaletteProvider>
          </BookmarksProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
