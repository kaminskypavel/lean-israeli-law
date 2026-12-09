"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useId, useState } from "react";

import { search, type TitleEntry } from "@/lib/search";

function statusNote(titles: TitleEntry[] | "loading" | "failed" | null, hits: number, query: string): string | null {
  if (titles === "failed") return "רשימת החוקים לא נטענה. נסו שוב בעוד רגע.";
  if (!Array.isArray(titles)) return "טוען את רשימת החוקים…";
  return hits === 0 ? `אין חוק ששמו מכיל את "${query.trim()}".` : null;
}

export function Search() {
  const [titles, setTitles] = useState<TitleEntry[] | "loading" | "failed" | null>(null);
  const [query, setQuery] = useState("");
  const router = useRouter();
  const id = useId();
  // close the results on every navigation, from here or from any other link
  const pathname = usePathname();
  const [shownAt, setShownAt] = useState(pathname);
  if (shownAt !== pathname) {
    setShownAt(pathname);
    setQuery("");
  }

  function load() {
    if (titles === "loading" || Array.isArray(titles)) return;
    setTitles("loading");
    fetch("/titles.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: TitleEntry[]) => setTitles(data))
      .catch(() => setTitles("failed"));
  }

  const hits = Array.isArray(titles) ? search(titles, query, 8) : [];
  const open = query.trim().length > 0;
  const note = statusNote(titles, hits.length, query);

  return (
    <form
      role="search"
      className="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (!hits[0]) return;
        setQuery("");
        router.push(`/law/${hits[0][0]}`);
      }}
    >
      <label htmlFor={id} className="visually-hidden">
        חיפוש חוק לפי שם
      </label>
      <input
        id={id}
        type="search"
        placeholder="חפשו חוק לפי שם…"
        autoComplete="off"
        value={query}
        onFocus={load}
        onChange={(e) => {
          load();
          setQuery(e.target.value);
        }}
      />
      {open && (
        <div className="results" aria-live="polite">
          {note ? (
            <p className="results-note">{note}</p>
          ) : (
            <ul>
              {hits.map(([pageid, title]) => (
                <li key={pageid}>
                  <Link href={`/law/${pageid}`} prefetch={false}>
                    {title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}
