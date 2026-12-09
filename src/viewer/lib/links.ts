const REPO = "https://github.com/kaminskypavel/lean-israeli-law";

export const wikisourcePage = (pageid: number) => `https://he.wikisource.org/?curid=${pageid}`;
export const wikisourceRevision = (revid: number) => `https://he.wikisource.org/w/index.php?oldid=${revid}`;
export const leanFile = (pageid: number) => `${REPO}/blob/main/src/Book/L${pageid}.lean`;
export const repository = REPO;
export const license = "https://creativecommons.org/licenses/by-sa/4.0/deed.he";
