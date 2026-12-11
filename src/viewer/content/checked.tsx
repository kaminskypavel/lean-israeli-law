// The faults a person compared with other published copies of the same law (the table in README.md,
// "Checked by hand"). `ordinal` is the provision's place in the law's page; check it after a data refresh.
import type { ReactNode } from "react";

export type Checked = {
  pageid: number;
  ordinal: number;
  law: string;
  from: string;
  to: string;
  before: string;
  target: string;
  after: string;
  verdict: string;
  evidence: ReactNode;
};

export const CHECKED: Checked[] = [
  {
    pageid: 8980,
    ordinal: 44,
    law: "חוק רישוי עסקים",
    from: "8א1",
    to: "203א",
    before: "סעיף 8א1(א)(4) מפנה ל",
    target: "סעיף 203א",
    after: " בחוק התכנון והבנייה.",
    verdict: "טעות בחוק עצמו",
    evidence: (
      <>
        גם <a href="https://www.nevo.co.il/law_html/law00/74267.htm">בנבו</a> כתוב 203א.{" "}
        <a href="https://www.gov.il/BlobFolder/reports/the_planning_and_building_law_chapter_ten/he/The_Planning_and_Building_Law_Chapter_Ten.pdf">
          ברשומות
        </a>{" "}
        ההגדרה נמצאת בסעיף 203.
      </>
    ),
  },
  {
    pageid: 316513,
    ordinal: 2,
    law: "החוק למניעת הטרדה מינית",
    from: "3",
    to: "37א",
    before: "סעיף 3(א)(6)(ב) מפנה ל",
    target: "סעיף 37א",
    after: " בחוק העונשין.",
    verdict: "טעות הקלדה בוויקיטקסט",
    evidence: (
      <>
        <a href="https://www.nevo.co.il/law_html/law00/72507.htm">בנבו</a> וגם{" "}
        <a href="https://www.btl.gov.il/Laws1/02_0131_000000.pdf">בביטוח הלאומי</a> כתוב 347א.
      </>
    ),
  },
  {
    pageid: 313060,
    ordinal: 50,
    law: "חוק מאבק בארגוני פשיעה",
    from: "תוספת 1",
    to: "412ד",
    before: "התוספת הראשונה מפנה ל",
    target: "סעיף 412ד(א)",
    after: " בחוק העונשין.",
    verdict: "טעות הקלדה בוויקיטקסט",
    evidence: (
      <>
        <a href="https://www.nevo.co.il/law_html/law00/73701.htm">בנבו</a> וגם{" "}
        <a href="https://www.gov.il/BlobFolder/dynamiccollectorresultitem/traf923/he/Law%20on%20Combating%20Criminal%20Organizations.pdf">
          באתר הממשלה
        </a>{" "}
        כתוב 413ד(א).
      </>
    ),
  },
  {
    pageid: 8989,
    ordinal: 636,
    law: "פקודת מס הכנסה",
    from: "187",
    to: "59א",
    before: "סעיף 187(ד) מפנה ל",
    target: "סעיף 59א(א)",
    after: " באותה פקודה.",
    verdict: "עדיין לא ברור",
    evidence: (
      <>
        <a href="https://www.nevo.co.il/law_html/law00/84255.htm">בנבו</a> כתוב 159א(א),{" "}
        <a href="https://www.btl.gov.il/Laws1/02_0103_000000.pdf">בביטוח הלאומי</a> כתוב 59א(א). צריך לבדוק
        ברשומות.
      </>
    ),
  },
];
