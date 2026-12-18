# Dev sources (not used by the live site)

Working files from the Claude session that built the editor. The live site uses only the files in the repo root.

- `claude-artifact-editor.html`: the claude.ai artifact version of the editor ("Engine Social Editor" artifact). It stores data with the artifact's own database instead of Google Drive.
- `cursed-cut-studio.html`: the restored Cursed Cut Studio page (the original pixel-art studio), kept as a backup.
- `build-parts/`: the pieces the editor was assembled from: layout, styles, Edit Bay, graphics and audio library, quality check. The earlier glass "hub" draft is here too.
- `tests/`: Playwright scripts used to test the editor with stand-in data. `look3.js`–`look7.js` test the artifact version, and `drivetest.js` tests the Drive version against a fake Google Drive. They expect the paths of the original session, so adjust the paths before running them.

Screenshots from testing aren't included.
