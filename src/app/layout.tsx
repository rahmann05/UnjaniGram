import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UnjaniGram — Media Sosial Kampus & Lab NoSQL MongoDB",
  description:
    "Platform media sosial kampus dan laboratorium rekayasa basis data NoSQL MongoDB dengan arsitektur berlapis Next.js.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-[var(--bg-canvas)] text-[var(--ink-primary)] font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--brand-evergreen)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Langsung ke konten utama
        </a>
        {children}
      </body>
    </html>
  );
}
