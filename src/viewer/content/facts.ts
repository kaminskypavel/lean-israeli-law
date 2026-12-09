// Fact cards the owner picks for the home page: a page id and one sentence about it.
// The numbers on each card come from the database; the build fails on an unknown id.
// app/page.tsx shows three more cards before these, ranked from the data (most cited,
// most citing, most published), so they can change with every refresh.
export const FACTS: { pageid: number; note: string }[] = [
  {
    pageid: 2000,
    note: "סעיף 7 מפנה לדף \"הכרזות על מקום מעצר\", שאינו בספר החוקים הפתוח.",
  },
];
