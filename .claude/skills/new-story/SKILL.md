---
name: new-story
description: Start a new story for this site, in any series (Shore story, Did you know, Neighbours, Road trip, Behind the motel). Use when asked to add, start or draft a full story. Takes a series, a name, and a year or ship if there is one, creates the story file with every field in place, and refuses to mark it ready until it has two sources and a "where sources disagree" note.
---

# New story

Arguments: a series and a working name, like `Road trip, Some Place`, plus a year if there is one. A ship and a year alone, like `Some Ship 1911`, means `Shore story` with `--ship`. If you can't tell the series, ask.

Only full stories go on the site. If they want a short daily social post, write nothing here and say so.

1. Run `npm run new-story -- "<Series>" "<Name>" [year] [--ship]`. It makes `src/content/upcoming/<slug>.md`. That folder is ignored by git because the repo is public.
2. `ship`, `type`, `aboard`, `lost` and `date` are optional. Leave out what doesn't apply. `null` for aboard or lost means "nobody recorded it", and the page says so.
3. Fill in fields only from what the owner wrote or gave you. Leave `TODO` in anything you don't know. Never invent a fact, name, quote, date, position or source.
4. If the owner supplies the words, use them exactly. Point out typos and wait for a yes before fixing them.
5. For a position, look it up in the Canadian Geographical Names Database, say where it came from, and wait for a yes. Put the source in `map.source`.
6. `carousel` passages are copied word for word from the story.
7. Tell the owner what is still `TODO`.

When they say it's finished, run `npm run ready -- <slug>`. It refuses unless there are at least two linked sources, a "Where sources disagree" note, and no `TODO` left. **Never set `status: ready` by hand to get around it.** If it refuses, pass on the list and stop.

Don't publish, commit or push unless asked. Publishing is `npm run publish-story -- <slug>`.
