import type { Metadata, Viewport } from "next";
import {
  Gochi_Hand,
  Noto_Sans_Devanagari,
  Noto_Sans_Kannada,
  Noto_Sans_Tamil,
  Noto_Sans_Telugu,
  Nunito,
} from "next/font/google";
import "./globals.css";

const gochiHand = Gochi_Hand({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-gochi",
  display: "swap",
});

const nunito = Nunito({
  weight: ["400", "600", "700", "800"],
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

const notoKannada = Noto_Sans_Kannada({
  weight: ["400", "600", "700"],
  subsets: ["kannada"],
  variable: "--font-noto-kn",
  preload: false,
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  weight: ["400", "600", "700"],
  subsets: ["devanagari"],
  variable: "--font-noto-hi",
  preload: false,
  display: "swap",
});

const notoTamil = Noto_Sans_Tamil({
  weight: ["400", "600", "700"],
  subsets: ["tamil"],
  variable: "--font-noto-ta",
  preload: false,
  display: "swap",
});

const notoTelugu = Noto_Sans_Telugu({
  weight: ["400", "600", "700"],
  subsets: ["telugu"],
  variable: "--font-noto-te",
  preload: false,
  display: "swap",
});

export const metadata: Metadata = {
  title: "Teach the Backbencher — Last Bench Chaos",
  description:
    "Teach a confused Indian college backbencher by voice or text. Then watch them take a 5-question exam using only what you actually taught.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#17483A",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const fontClasses = [
    gochiHand.variable,
    nunito.variable,
    notoKannada.variable,
    notoDevanagari.variable,
    notoTamil.variable,
    notoTelugu.variable,
  ].join(" ");

  return (
    <html lang="en" className={`${fontClasses} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full overflow-x-hidden bg-[#17483A] font-body text-[#F7F5E9]">
        {children}
      </body>
    </html>
  );
}
