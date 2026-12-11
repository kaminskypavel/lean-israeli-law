"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  ["/about", "על הפרויקט"],
  ["/references", "מקורות"],
] as const;

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="nav" aria-label="ראשי">
      {PAGES.map(([href, name]) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
          {name}
        </Link>
      ))}
    </nav>
  );
}
