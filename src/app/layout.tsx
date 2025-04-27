import React from "react";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { CommandPaletteProvider } from "@/context/command-palette-context";
import { CommandPaletteWrapper } from "@/components/command-palette-wrapper";
import { BookmarksProvider } from "@/context/bookmarks-context";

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
  metadataBase: new URL('https://aitools-handbook.com'),
  title: {
    template: '%s | AI Tools Handbook',
    default: 'AI Tools Handbook - A Curated Collection of AI Tools',
  },
  description: "Discover the best AI tools available on the internet. A comprehensive handbook for AI tools across various categories including chatbots, image generation, productivity, and more.",
  keywords: ["AI tools", "artificial intelligence", "machine learning", "chatbots", "image generation", "productivity", "AI handbook", "AI directory"],
  authors: [{ name: "AI Tools Handbook Team" }],
  creator: "AI Tools Handbook",
  publisher: "AI Tools Handbook",
  applicationName: "AI Tools Handbook",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://aitools-handbook.com",
    title: "AI Tools Handbook - A Curated Collection of AI Tools",
    description: "Discover the best AI tools available on the internet. A comprehensive handbook for AI tools across various categories.",
    siteName: "AI Tools Handbook",
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'AI Tools Handbook',
      }
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Tools Handbook - A Curated Collection of AI Tools",
    description: "Discover the best AI tools available on the internet. A comprehensive handbook for AI tools across various categories.",
    creator: "@aitoolshandbook",
    images: ['/twitter-image.png'],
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
  alternates: {
    canonical: '/',
    languages: {
      'en-US': '/en-US',
    },
  },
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
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <BookmarksProvider>
          <CommandPaletteProvider>
            {children}
            <CommandPaletteWrapper />
          </CommandPaletteProvider>
        </BookmarksProvider>
      </body>
    </html>
  );
}
