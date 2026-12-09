import { Frank_Ruhl_Libre } from "next/font/google";
import localFont from "next/font/local";

// The reading face of Hebrew books and statute books.
export const reading = Frank_Ruhl_Libre({ subsets: ["hebrew"], variable: "--font-reading", display: "swap" });

// Labels and numerals; the same face the preview cards use.
export const label = localFont({
  src: [
    { path: "../assets/fonts/Alef-Regular.ttf", weight: "400" },
    { path: "../assets/fonts/Alef-Bold.ttf", weight: "700" },
  ],
  variable: "--font-label",
  display: "swap",
});
