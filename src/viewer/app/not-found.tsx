import Link from "next/link";

export default function NotFound() {
  return (
    <main className="message">
      <h1>הדף לא נמצא</h1>
      <p>אין בספר החוקים הפתוח חוק בכתובת הזו.</p>
      <p>
        <Link href="/">לדף הבית ולחיפוש חוק</Link>
      </p>
    </main>
  );
}
