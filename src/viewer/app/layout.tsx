import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { license, repository } from "@/lib/links";
import "./globals.css";

// metadataBase is left unset: Next.js then uses the production URL on production,
// the deployment's own URL on previews, and localhost locally.
export const metadata: Metadata = {
  title: { default: "ספר החוקים הפתוח, נבדק ב־Lean", template: "%s · ספר החוקים הפתוח ב־Lean" },
  description: "6,204 חוקים מספר החוקים הפתוח שבוויקיטקסט, וכל הפניה ביניהם נבדקה בהוכחה ממוכנת.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <body>
        <header className="site">
          <Link href="/">ספר החוקים הפתוח, נבדק ב־Lean</Link>
        </header>
        {children}
        <footer className="site">
          <p>
            <strong>זה אינו הנוסח הרשמי של החוק ואינו ייעוץ משפטי.</strong> הנוסח הרשמי הוא זה שפורסם ברשומות.
            הטקסט הוא של ספר החוקים הפתוח בוויקיטקסט העברי, כפי שהיה ב־1 בדצמבר 2026, ונבדק במכונה בלבד.
          </p>
          <p>
            הטקסט נכתב בידי תורמי ויקיטקסט ומופץ ברישיון <a href={license}>CC BY-SA 4.0</a>. הקוד והנתונים:{" "}
            <a href={repository}>lean-israeli-law</a>.
          </p>
        </footer>
      </body>
    </html>
  );
}
