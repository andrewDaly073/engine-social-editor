# Engine Social Editor

The Engine Social video editing hub. You watch Claude edit live, step by step. It runs as a static site at **editor.enginesocial.ca**, and projects are saved in your own Google Drive.

- `index.html`: the editor (Overview, Edit Bay, Prep library, Review and Quality check)
- `drive.js`: saves to Google Drive, using JSON files in a Drive folder
- `config.js`: your Google client ID and Drive folder settings
- `DRIVE.md`: how the Drive files are laid out, and how Claude writes its edit steps

## Setup (once)

1. **Google client ID**
   - In Google Cloud Console, make a project and turn on the **Google Drive API**.
   - Under **OAuth consent screen**, choose External, leave it in Testing, and add your own Google account as a test user.
   - Under **Credentials**, create an **OAuth client ID** of the Web application type. Add `https://editor.enginesocial.ca` under Authorized JavaScript origins.
   - Paste the client ID into `config.js`. Never paste the client secret anywhere.
2. **GitHub Pages**
   - In the repo, go to Settings, then Pages. Pick Deploy from a branch, branch `main`, folder `/ (root)`.
   - The `CNAME` file already says `editor.enginesocial.ca`.
3. **GoDaddy DNS**
   - Add a record with type **CNAME**, name **editor**, value **andrewdaly073.github.io**.
   - Then go back to Pages settings and tick **Enforce HTTPS** once it's offered.
   - This doesn't touch the main site on Lovable.

On first sign-in, the editor makes a Drive folder called "Engine Social Editor" with `data` and `assets` inside.

## Limits

- Videos are read from Drive into the browser, so use 720p previews for review and leave full-quality files for the final export.
- The page checks Drive for Claude's changes every 4 seconds.
