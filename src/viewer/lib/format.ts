export const num = (x: number) => x.toLocaleString("he-IL");

/** The short name of a law: its title up to the year or the first bracket. */
export const shortTitle = (title: string) => title.split(/,| \[| \(/)[0]!.trim();
