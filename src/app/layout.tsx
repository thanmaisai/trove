import React from "react";
import { preconnect } from "react-dom";
import type { Metadata, Viewport } from "next";
import { Google_Sans_Flex } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { AuthProvider } from "@/context/auth-context";
import { BookmarksProvider } from "@/context/bookmarks-context";
import { DetailsProvider } from "@/context/details-context";
import { SnackbarProvider } from "@/context/snackbar-context";
import { env, siteUrl } from "@/lib/env";
import { DEVELOPER, SITE_DESCRIPTION } from "@/lib/structured-data";
import { THEME_KEY } from "@/lib/theme";
import { QueryProvider } from "@/context/query-provider";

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
  // Paints the page in the right theme before the styles arrive
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#131314' },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    template: '%s | Trove',
    default: 'Trove: AI apps, MCP servers and skills, picked by hand',
  },
  description: SITE_DESCRIPTION,
  authors: [{ name: DEVELOPER.name, url: DEVELOPER.url }],
  creator: DEVELOPER.name,
  publisher: "Trove",
  applicationName: "Trove",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  // Without a title and a description here, shared links use those of their own page
  openGraph: { type: "website", locale: "en_US", siteName: "Trove" },
  twitter: { card: "summary_large_image" },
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
  // Every search goes there, so the connection is ready before the first one
  if (env.NEXT_PUBLIC_SUPABASE_URL) preconnect(env.NEXT_PUBLIC_SUPABASE_URL, { crossOrigin: 'anonymous' });

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Add a script to prevent theme flashing. It also hides the unfiltered list on a page that opens with filters */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const t=localStorage.getItem('${THEME_KEY}');if(t)document.documentElement.dataset.theme=t}catch{}if(location.search)document.documentElement.dataset.filtered=''`,
          }}
        />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body
        className={`${googleSans.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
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
