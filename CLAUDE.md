# North of Pancake

A static Astro site of true stories of all kinds from the east shore of Lake Superior, run by one family. Shipwrecks are only one part of it. **This repo is public.** Anything committed can be read by anyone, for good.

## Content rules
- Every story has one `series`: Shore story, Did you know, Neighbours, Road trip or Behind the motel. The list lives in `src/series.mjs`.
- Only full stories get a page. Short daily social posts stay off the site.
- `ship`, `type`, `aboard`, `lost` and `date` are optional. Never write page text that assumes a ship. Use `byline()` or `listLine()`.
- Use the owner's words as written. Fix a typo only after telling them. Never rewrite, shorten or add to a story.
- Never invent a fact, name, quote, date or source.
- Unpublished stories live in `src/content/upcoming/`, which git ignores. Never commit one, never force-add one, and never name one in code, docs, commit messages or tests.
- `wreck-stories.md` is private and ignored. It has "Private notes" sections. Never copy from those into the repo.
- `status: hold` means it must not appear in any public build, sitemap, feed or image. `npm run ready` is the only way off hold, and only when the owner says so.
- No AI-made historical pictures. No picture shown as the real thing unless the owner supplied it with a credit. With no photo, use the map or a plain headline.
- No song lyrics.
- Some wrecks are graves. For those: no jokes, no "discover" language, no directions, and `motelLine: false`.
- Say plainly that the motel is the family's. One quiet mention per page. It must never read like an ad.
- Cookie-free analytics only. No tracking pixels, no social embed scripts.
- No email signup. If asked for one, remind the owner that Canadian anti-spam law requires consent and an unsubscribe link.
- Ask before pushing, or changing repo settings or DNS.

## Commands
See `README.md`. Before any push: `npm run build:preview && npm run build && npm test`.
`npm run screens -- dist-preview links/ about/` takes screenshots into `reports/` (Chrome needed). On Git Bash, leave the first slash off page names.

## Design decisions
- **Chart colours** (`src/styles/base.css`): buff land, pale blue shallows, white deep water, chart ink text. Magenta has one job, "be careful with this": rough positions, disagreements, corrections in a title, on-hold labels. Links are ink, not magenta.
- **Type**: Libre Caslon Condensed for headlines, Literata for reading. Trimmed to 55 KB together by `scripts/make-fonts.mjs`.
- **Home map** (`Voyage.astro`): north is always up. Scrolling sails the map north, in CSS only. With reduced motion or an older browser the whole coast shows still, with numbers matching the list. The map is hidden from screen readers and its links are out of the tab order, because the list below has the same links.
- The `animation-timeline` rules sit in an inline style on purpose. The CSS minifier breaks them otherwise.
- **Soft patches** tint only water when the story has a ship. For any other story they show over land too.
- **Places off the map** get a line at their true latitude saying how far off they are. The coast is never shrunk to fit them.
- **Depth numbers are real** NOAA readings. Never add made-up ones.
- **Social images** (`src/lib/images.ts`) shrink text to fit and stop the build if it can't, so nothing is cut off.
- **Addresses** go through `href()` or `storyUrl()`, because on GitHub Pages the site sits in a subfolder. The full address is one line in `src/site.mjs`.
