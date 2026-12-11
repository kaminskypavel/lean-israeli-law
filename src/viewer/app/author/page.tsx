import type { Metadata } from "next";

import { Portrait } from "@/components/portrait";
import { website } from "@/lib/links";

export const metadata: Metadata = { title: "אודות" };

/** All of it leads to the owner's site: the link's hit area covers the page. */
export default function Author() {
  return (
    <main className="author">
      <div>
        <h1>
          היי, אני <bdi>Pavel “PK” Kaminsky</bdi>
        </h1>
        <p>
          בניתי את האתר הזה עם <bdi>Claude</bdi>, כניסוי.
        </p>
        <a className="button" href={website}>
          לאתר שלי
          <svg viewBox="0 0 22 12" aria-hidden="true">
            <path d="M21 6H2M7 1L2 6l5 5" />
          </svg>
        </a>
      </div>
      <Portrait clip="geek" />
    </main>
  );
}
