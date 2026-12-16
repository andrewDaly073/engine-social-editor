// Fill in once. The client ID is public (it only works from the allowed website), so it is safe to keep here.
// Never put a client secret in this file.
window.ESE_CONFIG = {
  clientId: "",                       // e.g. "1234-abc.apps.googleusercontent.com" from Google Cloud Console
  folderName: "Engine Social Editor", // the Drive folder that holds projects (made on first sign-in)
  folderId: "",                       // optional: use an existing Drive folder by its id instead
  pollMs: 4000                        // how often to check Drive for Claude's changes
};
