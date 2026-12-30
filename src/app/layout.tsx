import type { Metadata } from "next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Syafana Academic Portal — Secondary BSD",
  description:
    "Portal Akademik Terpadu Syafana Islamic School Secondary BSD untuk Perencanaan, Review, Persetujuan, dan Publikasi Kalender Akademik.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${lora.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-[#F4F8FB] text-[#0F172A] antialiased font-sans text-base leading-[1.6]">
        {children}
      </body>
    </html>
  );
}
