"use client";

import Link from "next/link";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="message">
      <h1>משהו השתבש</h1>
      <p>לא הצלחנו לטעון את הדף. ייתכן שזו תקלה זמנית.</p>
      <p>
        <button type="button" onClick={() => retry()}>
          לנסות שוב
        </button>{" "}
        <Link href="/">לדף הבית</Link>
      </p>
    </main>
  );
}
