import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { Nav } from "@/components/nav";
import { Search } from "@/components/search";
import { getStat } from "@/db/queries";
import { checkTotals } from "@/lib/faults";
import { label, reading } from "@/lib/fonts";
import { num } from "@/lib/format";
import { license, repository, website } from "@/lib/links";
import "./globals.css";

// metadataBase is left unset: Next.js then uses the production URL on production,
// the deployment's own URL on previews, and localhost locally.
export async function generateMetadata(): Promise<Metadata> {
  const stat = await getStat();
  const { checked, broken } = checkTotals(stat);
  return {
    title: { default: "ספר החוקים הפתוח, נבדק ב־Lean", template: "%s · ספר החוקים הפתוח ב־Lean" },
    description: `${num(stat("laws"))} חוקים ותקנות. ${num(checked)} הפניות נבדקו ב־Lean, ו־${num(broken)} לא מובילות לשום מקום בספר.`,
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="he" dir="rtl" className={`${reading.variable} ${label.variable}`}>
      <body>
        <header className="masthead">
          <div className="band" aria-hidden="true" />
          <div className="masthead-row">
            <Link href="/" className="wordmark">
              ספר החוקים הפתוח <span>נבדק ב־Lean</span>
            </Link>
            <Nav />
            <Search />
          </div>
        </header>
        {children}
        <footer className="colophon">
          <div className="band" aria-hidden="true" />
          <p>
            <strong>זה אינו הנוסח הרשמי של החוק ואינו ייעוץ משפטי.</strong> הנוסח הרשמי מתפרסם ברשומות. הטקסט כאן הוא
            של ספר החוקים הפתוח בוויקיטקסט, נכון ל־1 בדצמבר 2026, ונבדק במחשב בלבד.
          </p>
          <p>
            הטקסט: תורמי ויקיטקסט, <a href={license} className="nowrap" dir="ltr">CC BY-SA 4.0</a>. הקוד וההוכחות:{" "}
            <a href={repository}>GitHub</a>. פרויקט של{" "}
            <a href={website}>
              <bdi>Pavel Kaminsky</bdi>
            </a>
            .
          </p>
        </footer>
      </body>
    </html>
  );
}
