import type { Metadata, Viewport } from "next";
import { Noto_Sans_Telugu } from "next/font/google";
import "./globals.css";

/**
 * Only one font family is loaded. Noto Sans Telugu carries both scripts, so
 * Telugu and English sit on the same baseline instead of falling back to two
 * different system fonts — which is what usually makes a Telugu/English page
 * look broken.
 */
const ui = Noto_Sans_Telugu({
  variable: "--font-ui",
  subsets: ["latin", "telugu"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "కొండలవేరు అభిప్రాయాల బోర్డు — Kondalaveru Opinion Board",
  description:
    "Badam, Bhagirathipuram Agraharam and Kondalaveru villagers sharing their views on the candidates in the Kondalaveru Gram Panchayat election.",
  applicationName: "Kondalaveru Opinion Board",
  openGraph: {
    title: "కొండలవేరు అభిప్రాయాల బోర్డు",
    description: "గ్రామస్తుల అభిప్రాయాలు — Kondalaveru Gram Panchayat",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f3" },
    { media: "(prefers-color-scheme: dark)", color: "#121110" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Defaults to Telugu. Each page renders <LangSync>, which corrects this
    // attribute when the visitor has chosen English — keeping the layout
    // itself statically renderable.
    <html lang="te" className={`${ui.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
