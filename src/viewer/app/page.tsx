import { count } from "drizzle-orm";

import { db } from "@/db/client";
import { law } from "@/db/schema";

export default async function Home() {
  const [row] = await db.select({ n: count() }).from(law);
  return <main>{row?.n.toLocaleString("he-IL")} חוקים</main>;
}
