import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "NeuroSeg — MRI Segmentation Pipeline",
  description:
    "AI-based MRI brain tumor segmentation using BFS region growing, graph cut, and dynamic programming. A DAA course project.",
  keywords: [
    "MRI segmentation",
    "brain tumor",
    "BFS",
    "graph cut",
    "dynamic programming",
    "DAA",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <TooltipProvider delayDuration={300}>{children}</TooltipProvider>
      </body>
    </html>
  );
}
