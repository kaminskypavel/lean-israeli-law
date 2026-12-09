import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { Search } from "@/components/search";
import { getStats } from "@/db/queries";
import { label, reading } from "@/lib/fonts";
import { num } from "@/lib/format";
import { license, repository } from "@/lib/links";
import "./globals.css";

// metadataBase is left unset: Next.js then uses the production URL on production,
// the deployment's own URL on previews, and localhost locally.
export async function generateMetadata(): Promise<Metadata> {
  const { laws } = await getStats();
  return {
    title: { default: "ספר החוקים הפתוח, נבדק ב־Lean", template: "%s · ספר החוקים הפתוח ב־Lean" },
    description: `${num(Number(laws))} חוקים ותקנות מספר החוקים הפתוח שבוויקיטקסט, וכל הפניה ביניהם נבדקה בהוכחה ממוכנת.`,
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="he" dir="rtl" className={`${reading.variable} ${label.variable}`}>
      <body>
        <header className="masthead">
          <div className="masthead-row">
            <Link href="/" className="wordmark">
              ספר החוקים הפתוח <span>נבדק ב־Lean</span>
            </Link>
            <Search />
          </div>
        </header>
        {children}
        <footer className="colophon">
          <div className="band" aria-hidden="true" />
          <p>
            <strong>זה אינו הנוסח הרשמי של החוק ואינו ייעוץ משפטי.</strong> הנוסח הרשמי הוא זה שפורסם ברשומות.
            הטקסט הוא של ספר החוקים הפתוח בוויקיטקסט העברי, כפי שהיה ב־1 בדצמבר 2026, ונבדק במכונה בלבד.
          </p>
          <p>
            הטקסט נכתב בידי תורמי ויקיטקסט ומופץ ברישיון <a href={license} className="nowrap" dir="ltr">CC BY-SA 4.0</a>. הקוד, ההוכחות
            והנתונים: <a href={repository}>lean-israeli-law</a>.
          </p>
        </footer>
      </body>
    </html>
  );
}
