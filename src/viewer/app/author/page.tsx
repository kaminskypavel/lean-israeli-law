import type { Metadata } from "next";

import { Portrait } from "@/components/portrait";
import { cartoonScene, cartoonStill, website } from "@/lib/links";

export const metadata: Metadata = { title: "אודות" };

const SCENES = [
  {
    clip: "founder",
    title: "סטארטאפ",
    note: (
      <>
        בונה סטארטאפ משלי. לפני כן, הנדסה והובלת AI בשתי קרנות הון סיכון: <bdi>Aleph</bdi> ו־<bdi>Entrée Capital</bdi>.
      </>
    ),
  },
  {
    clip: "lift",
    stop: "barbell",
    title: "קרוספיט",
    note: (
      <>
        הבעלים של <bdi>CrossFit Panda</bdi>, וגם מתחרה.
      </>
    ),
  },
  { clip: "dad", stop: "family", title: "אבא עייף", note: "דברים גדולים מתחילים בקטן." },
] as const;

export default function Author() {
  return (
    <main className="leaf">
      <div className="leaf-head">
        <div>
          <h1>
            היי, אני <bdi>Pavel “PK” Kaminsky</bdi>.
          </h1>
          <p>
            בניתי את האתר הזה עם <bdi>Claude</bdi>, כניסוי.
          </p>
          <a className="button" href={website}>
            לאתר שלי
          </a>
        </div>
        <Portrait clip="geek" label="דמות מצוירת עם מחשב נייד באחו" scene={cartoonScene} />
      </div>
      <ul className="scenes">
        {SCENES.map((s) => (
          <li key={s.clip}>
            <img src={cartoonStill(s.clip)} width={690} height={768} alt="" loading="lazy" />
            <div>
              <h2>
                <a href={`${website}?w=${"stop" in s ? s.stop : s.clip}`}>{s.title}</a>
              </h2>
              <p>{s.note}</p>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
