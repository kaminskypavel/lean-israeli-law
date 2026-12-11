import type { Metadata } from "next";
import Link from "next/link";

import { getStat } from "@/db/queries";
import { checkTotals } from "@/lib/faults";
import { num as n } from "@/lib/format";
import { repository, website } from "@/lib/links";

export const metadata: Metadata = { title: "על הפרויקט" };

export default async function About() {
  const stat = await getStat();
  const { checked, broken } = checkTotals(stat);
  return (
    <main className="leaf">
      <h1>על הפרויקט</h1>
      <section>
        <h2>מי בנה</h2>
        <div>
          <p>
            פרויקט של{" "}
            <a href={website} className="owner">
              <bdi>Pavel Kaminsky</bdi>
            </a>
            , שנבנה עם Claude כניסוי.
          </p>
          <p>
            מצאתם טעות? <a href={`${repository}/issues`}>כתבו ב־GitHub</a>.
          </p>
        </div>
      </section>
      <section>
        <h2>מה יש כאן</h2>
        <div>
          <p>
            {n(stat("laws"))} חוקים ותקנות מספר החוקים הפתוח, החקיקה הישראלית בוויקיטקסט. בדף של כל חוק: הנוסח, החוקים
            שהוא מפנה אליהם, החוקים שמפנים אליו, וההפניות השבורות שנמצאו בו.
          </p>
        </div>
      </section>
      <section>
        <h2>מה נבדק</h2>
        <div>
          <p>
            {n(checked)} הפניות, מסעיף לסעיף ומחוק לחוק. {n(broken)} מהן מצביעות על חוק או סעיף שאינם בספר.
          </p>
          <p>
            נבדקו גם {n(stat("borrowed"))} הגדרות שחוק אחד לוקח מחוק אחר. {n(stat("borrowed_faults"))} מהן לא נמצאו שם, ולא
            תמיד זו שגיאה: לפעמים ההגדרה מנוסחת אחרת.
          </p>
        </div>
      </section>
      <section>
        <h2>למה Lean</h2>
        <div>
          <p>
            גם סקריפט היה מוצא את אותן תקלות. ב־Lean רשימת התקלות של כל חוק היא משפט מוכח: מי שישנה את החוק או את הרשימה
            יקבל הוכחה שנכשלת.
          </p>
        </div>
      </section>
      <section>
        <h2>מה לא נבדק</h2>
        <div>
          <p>
            המשמעות. המחשב יודע איזה סעיף מפנה לאיזה סעיף, ולא מה החוק דורש או מתיר. אף עורך דין לא עבר על התוצאות, ורק{" "}
            <Link href="/#checked">ארבע הפניות נבדקו ידנית</Link>.
          </p>
          <p>הפניה שבורה היא תקלה בטקסט שבוויקיטקסט. רק ברשומות אפשר לראות אם הטעות היא בחוק עצמו.</p>
        </div>
      </section>
    </main>
  );
}
