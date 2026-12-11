import { getStat } from "@/db/queries";
import { CARD_SIZE, card } from "@/lib/card";
import { checkTotals } from "@/lib/faults";

export const size = CARD_SIZE;
export const contentType = "image/png";
export const alt = "ספר החוקים הפתוח, נבדק בהוכחה ממוכנת";

export default async function Image() {
  const stat = await getStat();
  const { checked, broken } = checkTotals(stat);
  return card("כל הפניה נבדקה בהוכחה ממוכנת", "ספר החוקים הפתוח", [
    { value: stat("laws"), label: "חוקים ותקנות" },
    { value: checked, label: "הפניות נבדקו" },
    { value: broken, label: "לא מובילות לשום מקום", accent: true },
  ]);
}
