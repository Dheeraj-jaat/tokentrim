import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const appUrl =
  process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "TokenTrim by Meterline — Free LLM API Cost Optimizer",
  description:
    "Audit your LLM API bill across 7 providers in 60 seconds. Find safe model downgrades, smart routing, prompt caching, and batch savings with zero fluff.",
  openGraph: {
    title: "TokenTrim by Meterline — Cut Your LLM API Bill Without Guesswork",
    description:
      "Deterministic cost analysis across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, Groq, and Together AI.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenTrim by Meterline — Free LLM Cost Optimizer",
    description:
      "See how much you can save on LLM APIs via safe downgrades, routing, caching, and batch pricing.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        {children}
      </body>
    </html>
  );
}
