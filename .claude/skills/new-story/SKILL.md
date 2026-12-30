---
name: new-story
description: Start a new shipwreck or shore story for this site. Use when asked to add, start or draft a new story. Takes a ship and a year, creates the story file with every field in place, and refuses to mark it ready until it has two sources and a "where sources disagree" note.
---

# New story

Arguments: a ship and a year, like `Cottage Queen 1911`. If either is missing, ask.

1. Run `npm run new-story -- "<Ship>" <year>`. It makes `src/content/upcoming/<slug>.md`. That folder is ignored by git because the repo is public.
2. Fill in fields only from what the owner wrote or gave you. Leave `TODO` in anything you don't know. Never invent a fact, name, quote, date, position or source.
3. If the owner supplies the words, use them exactly. Point out typos and wait for a yes before fixing them.
4. For a position, look it up in the Canadian Geographical Names Database, say where it came from, and wait for a yes. Put the source in `map.source`.
5. `carousel` passages are copied word for word from the story.
6. Tell the owner what is still `TODO`.

When they say it's finished, run `npm run ready -- <slug>`. It refuses unless there are at least two linked sources, a "Where sources disagree" note, and no `TODO` left. **Never set `status: ready` by hand to get around it.** If it refuses, pass on the list and stop.

Don't publish, commit or push unless asked. Publishing is `npm run publish-story -- <slug>`.
