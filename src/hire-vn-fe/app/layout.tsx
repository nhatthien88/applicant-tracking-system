import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/context/auth-context";

const lora = localFont({
  src: "./fonts/Lora-Variable.woff2",
  variable: "--font-serif",
  display: "swap",
});

const ibmPlexSans = localFont({
  src: "./fonts/IBMPlexSans-Variable.woff2",
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "HireVN — Hệ thống Quản trị Tuyển dụng & Hồ sơ Ứng viên",
  description: "Nền tảng quản lý tin tuyển dụng, tiếp nhận và rà soát hồ sơ ứng viên theo quy chuẩn nhân sự Việt Nam.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`h-full antialiased ${lora.variable} ${ibmPlexSans.variable}`}>
      <body className="min-h-full flex flex-col bg-[#F7F6F2] text-[#3A3A3A]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
