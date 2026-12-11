"use client";

import Link from "next/link";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="message">
      <h1>משהו השתבש</h1>
      <p>הדף לא נטען. נסו שוב בעוד רגע.</p>
      <p>
        <button type="button" onClick={() => retry()}>
          לנסות שוב
        </button>{" "}
        <Link href="/">לדף הבית</Link>
      </p>
    </main>
  );
}
