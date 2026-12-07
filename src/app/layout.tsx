import type { Metadata } from "next";
import "./globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://miguelacm.es/tools/alfabeto-nato";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "NATO Phonetic Alphabet Converter — Free Online Tool", template: "%s | NATO Phonetic Alphabet Converter" },
  description: "Spell any word with the NATO phonetic alphabet or the Spanish spelling alphabet, and copy the result. 100% in your browser.",
  authors: [{ name: "Miguel Ángel Colorado Marin", url: "https://miguelacm.es" }],
  creator: "Miguel Ángel Colorado Marin",
  openGraph: { title: "NATO Phonetic Alphabet Converter — Free Online Tool", description: "Spell any word with the NATO phonetic alphabet or the Spanish spelling alphabet, and copy the result. 100% in your browser.", url: SITE_URL, siteName: "NATO Phonetic Alphabet Converter — MACM", type: "website" },
  twitter: { card: "summary_large_image", title: "NATO Phonetic Alphabet Converter — Free Online Tool", description: "Spell any word with the NATO phonetic alphabet or the Spanish spelling alphabet, and copy the result. 100% in your browser." },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="author" href="https://miguelacm.es" />
        <meta name="author" content="Miguel Ángel Colorado Marin" />
        <meta name="copyright" content="Miguel Ángel Colorado Marin — miguelacm.es" />
      </head>
      <body className="antialiased">
        {children}
        <footer className="pb-8 text-center text-xs text-text-muted/40">
          ⚡ by{" "}
          <a href="https://miguelacm.es" target="_blank" rel="noopener noreferrer" className="text-text-muted/60 transition-colors hover:text-text-muted underline-offset-2 hover:underline">MACM · miguelacm.es</a>
          {" · "}
          <a href="https://github.com/m-a-c-m/AlfabetoNato" target="_blank" rel="noopener noreferrer" className="text-text-muted/60 transition-colors hover:text-text-muted underline-offset-2 hover:underline">Open source</a>
        </footer>
      </body>
    </html>
  );
}
