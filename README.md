# North of Pancake

Our story site: shore stories, Did you know, Neighbours, Road trip and Behind the motel. You're reading this because it's been a while. Here is everything you do, in the order you'll need it.

**This repo is public.** Only published stories go in it. Unpublished ones sit in `src/content/upcoming/` on your computer, and git ignores that folder. **Nothing else backs it up, so copy it somewhere safe.** The same goes for `wreck-stories.md`.

## See the site on your computer
You need [Node](https://nodejs.org/) 22 or newer. The first time, in this folder:

    npm install

Then, whenever you want to look:

    npm run dev

Open the address it prints. This shows everything, including unpublished and held stories, each with a label. To see it on your phone, use the "Network" address on the same wifi.

## Post a story that's ready
1. While `npm run dev` is running, open `/kit/<story>/` on your phone for the shot list, captions and images.
2. Publish it:

       npm run publish-story -- william-example-1901

3. Check it, then send it up:

       npm run build:preview
       npm run build
       npm test
       git add src/content/stories
       git commit -m "Publish William Example"
       git push

4. Wait about two minutes, then open the story page to be sure it's there. After that, post from its kit page.

## Add a new story
Only full stories go here. Short daily posts stay on Facebook, Instagram and TikTok.

In Claude Code, type `/new-story` with the series and a name. Or by hand, with the year if there is one, and `--ship` if it's about a ship:

    npm run new-story -- "Road trip" "Example Falls"
    npm run new-story -- "Shore story" "William Example" 1901 --ship

Fill in every `TODO` in the file it makes. Delete lines that don't apply, such as the number aboard. Then:

    npm run ready -- william-example-1901

It says no until the story has two sources and a "Where sources disagree" note.

## Take a story off hold
Do whatever it was waiting for first. Then:

    npm run ready -- the-story-name

That marks it ready. It still isn't public until you publish it as above.

## Fix a mistake in a published story
Edit its file in `src/content/stories/`, then do step 3 above.
The word-for-word test compares stories with `wreck-stories.md`, so make the same change there.

## Add a photo or reel
Reel: put the `.mp4`, a poster image and a captions file (`.vtt`) in `public/video/`, then add this to the story, using this site's full address path:

    video:
      src: /lost-wrecks-lake-superior/video/name.mp4
      poster: /lost-wrecks-lake-superior/video/name.jpg
      captions: /lost-wrecks-lake-superior/video/name.vtt

## Add or rename a series
Edit the list in `src/series.mjs`. If you rename one, change it in its stories too. A series gets its own page once it has a published story.

## Change the name, address, email or social links
All in `src/site.mjs`. Images and links update themselves on the next build.

## How it goes live
Every `git push` runs `.github/workflows/deploy.yml`, which builds, tests and publishes to GitHub Pages. If a test fails, the old site stays up. See the **Actions** tab on GitHub.

## Other checks
- `npm run links` lists outside links that don't open.
- `npm run screens` takes screenshots into `reports/`.

Shoreline and road data © OpenStreetMap contributors (ODbL). Depths from NOAA. Typefaces under the SIL Open Font License.
