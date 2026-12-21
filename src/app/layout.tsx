import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UnjaniGram — Arsitektur & Backend NoSQL MongoDB",
  description:
    "Platform media sosial dan laboratorium rekayasa basis data NoSQL MongoDB dengan arsitektur berlapis Next.js.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-[var(--bg-canvas)] text-[var(--ink-primary)] font-sans">
        {children}
      </body>
    </html>
  );
}
