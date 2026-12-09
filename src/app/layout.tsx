import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Syafana Academic Portal — Secondary BSD (SPARK)",
  description:
    "Sistem Penyusunan & Pengesahan Kalender Akademik Terpadu serta Pengolahan Rapor Subbab 2.5 Syafana Islamic School Secondary-BSD.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${jakarta.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen bg-[#F8FAFC] text-[#0F172A] antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
