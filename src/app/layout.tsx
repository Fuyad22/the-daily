import type { Metadata } from "next";
import { Domine, Libre_Baskerville, Libre_Franklin, Tiro_Bangla } from "next/font/google";
import "./globals.css";
import { SITE_NAME, SITE_URL } from "@/lib/site";

// No weights listed on purpose: this loads the one variable file, which has them
// all. When asked for separate Domine weights, Google sometimes answers with
// links next/font cannot read, and the whole build stops.
const domine = Domine({
  variable: "--font-domine",
  subsets: ["latin"],
});

const libreBaskerville = Libre_Baskerville({
  variable: "--font-libre-baskerville",
  subsets: ["latin"],
  weight: ["400", "700"],
  style: ["normal", "italic"],
});

const libreFranklin = Libre_Franklin({
  variable: "--font-libre-franklin",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

// Tiro Bangla only ships one weight (regular). It sets every Bangla letter on
// the site: globals.css puts it after the Latin fonts, which have none.
const tiroBangla = Tiro_Bangla({
  variable: "--font-tiro-bangla",
  subsets: ["bengali"],
  weight: "400",
  style: ["normal", "italic"],
});

const title = SITE_NAME;
const description = "Independent daily reporting and analysis.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: title,
    template: `%s — ${title}`,
  },
  description,
  alternates: {
    types: { "application/rss+xml": "/rss.xml" },
  },
  openGraph: {
    title,
    description,
    siteName: title,
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // globals.css scrolls smoothly; this keeps page changes instant.
      data-scroll-behavior="smooth"
      className={`${domine.variable} ${libreBaskerville.variable} ${libreFranklin.variable} ${tiroBangla.variable}`}
    >
      <body className="min-h-screen bg-paper font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
