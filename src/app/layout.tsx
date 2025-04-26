import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "AI Tools Handbook - A Curated Collection of AI Tools",
  description: "Discover the best AI tools available on the internet. A comprehensive handbook for AI tools across various categories including chatbots, image generation, productivity, and more.",
  keywords: "AI tools, artificial intelligence, machine learning, chatbots, image generation, productivity, AI handbook, AI directory",
  authors: [{ name: "AI Tools Handbook Team" }],
  creator: "AI Tools Handbook",
  publisher: "AI Tools Handbook",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://aitools-handbook.com",
    title: "AI Tools Handbook - A Curated Collection of AI Tools",
    description: "Discover the best AI tools available on the internet. A comprehensive handbook for AI tools across various categories.",
    siteName: "AI Tools Handbook",
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Tools Handbook - A Curated Collection of AI Tools",
    description: "Discover the best AI tools available on the internet. A comprehensive handbook for AI tools across various categories.",
    creator: "@aitoolshandbook",
  },
  robots: {
    index: true,
    follow: true,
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
