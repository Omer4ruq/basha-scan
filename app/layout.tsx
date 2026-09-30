import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Instrument_Serif, Hind_Siliguri } from "next/font/google";
import { meta } from "@/lib/content";
import "./globals.css";

const sans = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", weight: ["300", "400", "500", "600", "700"] });
const serif = Instrument_Serif({ subsets: ["latin"], variable: "--font-serif", weight: "400", style: ["normal", "italic"] });
const bn = Hind_Siliguri({ subsets: ["bengali", "latin"], variable: "--font-bn", weight: ["500", "600"] });

export const metadata: Metadata = { title: meta.title, description: meta.description };
export const viewport: Viewport = { themeColor: "#0d1216" };

// Runs before first paint: saved theme, else the OS preference.
const themeScript = `(function(){var t;try{t=localStorage.getItem("bs-theme")}catch(e){}if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}document.documentElement.setAttribute("data-theme",t);})()`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="dark" className={`${sans.variable} ${serif.variable} ${bn.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
