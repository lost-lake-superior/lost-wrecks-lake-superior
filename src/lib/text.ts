/** Straight quotes to curly ones. Changes the marks, never the words. */
export const smart = (s: string) =>
  s.replace(/(^|[\s(\[“])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s(\[“])'/g, '$1‘').replace(/'/g, '’');

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The only markup used in "How we know" is links. */
export const linksToHtml = (md: string) =>
  md.split(/(\[[^\]]+\]\([^\s]+\))/).map((part) => {
    const m = part.match(/^\[([^\]]+)\]\(([^\s]+)\)$/);
    return m ? `<a href="${esc(m[2])}">${esc(smart(m[1]))}</a>` : esc(smart(part));
  }).join('');

export const words = (s: string) => s.trim().split(/\s+/).length;
export const WORDS_PER_MINUTE = 150;
export const speakingSeconds = (s: string) => (words(s) / WORDS_PER_MINUTE) * 60;
