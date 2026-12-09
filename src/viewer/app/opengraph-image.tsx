import { getStats } from "@/db/queries";
import { CARD_SIZE, card } from "@/lib/card";

export const size = CARD_SIZE;
export const contentType = "image/png";
export const alt = "ספר החוקים הפתוח, נבדק בהוכחה ממוכנת";

export default async function Image() {
  const s = await getStats();
  return card("כל הפניה נבדקה בהוכחה ממוכנת", "ספר החוקים הפתוח", [
    { value: s.external ?? 0, label: "הפניות בין חוקים" },
    { value: s.laws ?? 0, label: "חוקים" },
    { value: s.external_faults ?? 0, label: "הפניות לדפים חסרים", accent: true },
  ]);
}
