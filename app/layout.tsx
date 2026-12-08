import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

// Inter is a variable font, so weights 400 to 800 all come from this one file.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "ScopeShield: turn a vague client request into a clear brief",
  description:
    "Paste a client request. See what the client actually said, what is unclear, and what is missing, then copy the questions to send back.",
};

// Runs before first paint so the page never flashes the wrong theme.
// Static string, no user input. Keep the key and the colours in sync with app/page.tsx and globals.css.
const THEME_INIT_SCRIPT = `(function () {
  try {
    var mode = "system";
    try {
      var saved = window.localStorage.getItem("scopeshield-theme");
      if (saved === "light" || saved === "dark" || saved === "system") mode = saved;
    } catch (e) {}
    var dark = mode === "dark" || (mode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    var root = document.documentElement;
    root.setAttribute("data-theme", dark ? "dark" : "light");
    root.setAttribute("data-theme-mode", mode);
    root.style.colorScheme = dark ? "dark" : "light";
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "theme-color");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", dark ? "#121212" : "#F2F4F7");
  } catch (e) {}
})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the script above sets data-theme attributes on <html> before React hydrates.
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
