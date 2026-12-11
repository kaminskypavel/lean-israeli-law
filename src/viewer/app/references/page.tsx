import type { Metadata } from "next";

import { license, repository } from "@/lib/links";

export const metadata: Metadata = { title: "מקורות" };

type Entry = { name: string; href: string; note: string };

const GROUPS: { title: string; entries: Entry[] }[] = [
  {
    title: "נוסח החוקים",
    entries: [
      {
        name: "ספר החוקים הפתוח",
        href: "https://he.wikisource.org/wiki/%D7%A1%D7%A4%D7%A8_%D7%94%D7%97%D7%95%D7%A7%D7%99%D7%9D_%D7%94%D7%A4%D7%AA%D7%95%D7%97",
        note: "הטקסט של כל החוקים באתר, מאת תורמי ויקיטקסט העברי.",
      },
      {
        name: "עותק הנתונים של ויקיטקסט",
        href: "https://dumps.wikimedia.org/hewikisource/20261201/",
        note: "הגרסה שנבדקה: 1 בדצמבר 2026.",
      },
    ],
  },
  {
    title: "השוואה ידנית",
    entries: [
      { name: "נבו", href: "https://www.nevo.co.il/", note: "נוסח מלא של ארבעת החוקים שנבדקו ידנית." },
      { name: "המוסד לביטוח לאומי", href: "https://www.btl.gov.il/", note: "עותק של החוק למניעת הטרדה מינית ושל פקודת מס הכנסה." },
      { name: "אתר הממשלה", href: "https://www.gov.il/", note: "פרסום ברשומות של חוק התכנון והבנייה, ועותק של חוק מאבק בארגוני פשיעה." },
    ],
  },
  {
    title: "ההוכחות",
    entries: [
      { name: "Lean", href: "https://lean-lang.org", note: "שפת התכנות שבודקת את ההוכחות." },
      { name: "lean-israeli-law", href: repository, note: "הקוד של הפרויקט, קובץ Lean לכל חוק ורשימות כל התקלות." },
    ],
  },
  {
    title: "פרויקטים דומים",
    entries: [
      { name: "lean-us-law", href: "https://github.com/lexifina/lean-us-law", note: "החקיקה הפדרלית והמדינתית בארצות הברית. הפרויקט הזה הולך בעקבותיו." },
      { name: "lean-canadian-law", href: "https://github.com/richardsondx/lean-canadian-law", note: "החקיקה הפדרלית בקנדה, באנגלית ובצרפתית." },
      { name: "lean-dutch-law", href: "https://github.com/degrootruben/lean-dutch-law", note: "החקיקה הארצית בהולנד." },
      { name: "lean-law-map", href: "https://github.com/lszoszk/lean-law-map", note: "מפה של פרויקטים שכותבים חוקים ב־Lean." },
      { name: "global-law", href: "https://github.com/lexifina/global-law", note: "חוקים מכל העולם ב־git, כולל ישראל." },
    ],
  },
  {
    title: "רישיונות",
    entries: [
      { name: "CC BY-SA 4.0", href: license, note: "הטקסט של החוקים וכל קובץ שנוצר ממנו." },
      { name: "Apache 2.0", href: `${repository}/blob/HEAD/LICENSE`, note: "הקוד." },
    ],
  },
];

export default function References() {
  return (
    <main className="leaf">
      <h1>מקורות</h1>
      {GROUPS.map((g) => (
        <section key={g.title}>
          <h2>{g.title}</h2>
          <ul>
            {g.entries.map((e) => (
              <li key={e.href}>
                <a href={e.href}>
                  <bdi>{e.name}</bdi>
                </a>
                <p>{e.note}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
