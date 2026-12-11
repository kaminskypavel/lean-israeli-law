export const website = "https://www.pavel-kaminsky.com/";
// the animations of the owner's site, served from its own CDN
const story = "https://cdn.pavel-kaminsky.com/story/v2";
export const cartoon = (clip: string, codec: "hevca.mov" | "vp9a.webm") => `${story}/loop-${clip}.md.${codec}`;
export const cartoonStill = (clip: string) => `${story}/loop-${clip}.poster.webp`;
export const cartoonScene = `${story}/bg-meadow-wide.v2.1280.webp`;
export const repository = "https://github.com/kaminskypavel/lean-israeli-law";
export const wikisourcePage = (pageid: number) => `https://he.wikisource.org/?curid=${pageid}`;
export const wikisourceRevision = (revid: number) => `https://he.wikisource.org/w/index.php?oldid=${revid}`;
export const leanFile = (pageid: number) => `${repository}/blob/HEAD/src/Book/L${pageid}.lean`;
export const license = "https://creativecommons.org/licenses/by-sa/4.0/deed.he";
