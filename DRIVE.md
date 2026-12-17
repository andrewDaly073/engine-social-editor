# How the editor stores data in Google Drive (for Claude)

The folder is `Engine Social Editor/` in the signed-in user's Drive. It holds:
- `data/`: one JSON file per collection, per writer
- `assets/`: uploaded media. An asset id is its Drive file id.

## Files

A document lives at a path such as `projects/<id>` or `projects/<id>/ops/0001`. Its collection is everything before the last `/`, and its id is the last part. Each collection is one file:

    <collection path with "/" written as "__">.<writer>.json   →   { "<docId>": { ...fields }, ... }

Examples:
- `projects.app.json`
- `projects__abc__ops.claude.json`
- `requests.claude.json`

**Each writer writes only its own files.** The page writes `*.app.json`. Claude writes `*.claude.json`, made through the Drive connector, so it can edit them later. Readers merge every writer's file for a collection, oldest file first, field by field, so the newest write wins. A doc set to `null` is deleted.

To change a field on a doc the page made, such as a request's `status`, Claude writes just that field into its own file, for example `requests.claude.json` → `{ "<requestId>": { "status": "done" } }`.

## Collections

- `meta`: doc `current` holds `{ project }`, the project that is open.
- `projects/<id>`: `{ title, created, sourceLink (Drive link to the Tella export), source (asset id), preview, poster, previewLabel, exportApprovedAt }`.
- `prep/<id>`: `{ script, notes, assets[], graphics:{style, picks[], color}, music:{picks[]}, sfx:{picks[]} }`.
- `requests`: `{ project, kind: new-project | start-edit | note | review-note | export | qc, t, text, status: new | working | done, at }`.
- `library`: your uploads, `{ kind: graphic | music | sfx, style (category), name, asset }`.
- `projects/<id>/ops/<0001…>`: one per edit step, `{ n, at, kind (look|think|cut|trim|add|move|delete|render|done), text, why, t, track (V1|V2|T1|A1|A2|A3), patch }`.
  - `patch` = `{ source, duration, add:[clip], update:[{id,…}], remove:[clipId] }`.
  - `clip` = `{ id, track, start, end, in (V1 source second), label, text, pos, image, audio }`.
  - V1 must be the real cut list.
- `projects/<id>/boards/<0001…>`: the storyboard, one per graphic, written by Claude: `{ t, end (seconds), name, note, asset (still image id, or a small data:image URL), color (hex it was rendered in), fixed (true = real screenshot, never tinted) }`.
- `projects/<id>/frames/<n>`: `{ t, img (small data:image URL) }`, finished frames every few seconds. The Edit Bay monitor shows them when there is no playable source.
- `projects/<id>/edit/live`: `{ state: working | rendering | idle, step, t, track, progress }`.
- `projects/<id>/qc/report`: `{ state: running | done, at, items:[{ area, level: fail | warn | pass, t, text, fix, fixed }] }`.
- `projects/<id>/qc/checks`: Andrew's own sign-off. Never write to it.

## Workflow

The rough cut is done in Tella. Claude's first op sets the Tella export as the source, as one V1 clip. Later ops trim and add layers: text, graphics, music and sound effects. Write each op as you go, not at the end, so Andrew can watch.

Colour: `prep/<id>.graphics.color` is the accent Andrew picked for every graphic (hex, or null = the style's own). Render in it, then re-upload the stills with that `color`. A `review-note` request with `board` is a change to that storyboard frame.

Library picks: use uploaded items as they are.
- Built-in music and sound effects (ids `m0…`, `s0…`) are only sketches. Match their feel with a licensed file, and ask before spending credits to generate one.
- Built-in graphics are mock-ups. Rebuild the picked types in the picked style, with the video's real words.

Quality check, on a `qc` request:
- Check each area: hook in the first 30 seconds, gaps, audio levels and ducking, captions against the script, graphics style and how long they're readable, facts, brand, call to action, and technical (1080p, no black frames).
- Write the items into `qc/report` with timestamps, then set `state:'done'` and mark the request done.
