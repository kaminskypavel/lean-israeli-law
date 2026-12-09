"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";

import { search, type TitleEntry } from "@/lib/search";

/** Title search over the static index, loaded on first focus; no database reads. */
export function Search({ big = false }: { big?: boolean }) {
  const [index, setIndex] = useState<TitleEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const loading = useRef(false);
  const router = useRouter();
  const id = useId();

  function load() {
    if (index || loading.current) return;
    loading.current = true;
    fetch("/titles.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: TitleEntry[]) => setIndex(data))
      .catch(() => {
        loading.current = false;
        setFailed(true);
      });
  }

  const hits = index ? search(index, query, 8) : [];
  const open = query.trim().length > 0;

  return (
    <form
      role="search"
      className={big ? "search big" : "search"}
      onSubmit={(e) => {
        e.preventDefault();
        if (hits[0]) router.push(`/law/${hits[0][0]}`);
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
          {failed ? (
            <p className="results-note">רשימת החוקים לא נטענה. נסו שוב בעוד רגע.</p>
          ) : !index ? (
            <p className="results-note">טוען את רשימת החוקים…</p>
          ) : hits.length === 0 ? (
            <p className="results-note">אין חוק ששמו מכיל את &quot;{query.trim()}&quot;.</p>
          ) : (
            <ul>
              {hits.map(([pageid, title]) => (
                <li key={pageid}>
                  <Link href={`/law/${pageid}`} prefetch={false} onClick={() => setQuery("")}>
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
