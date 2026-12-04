# Clarity Agent, the app

Clarity Agent as an app for macOS, Windows and Linux: the agent's window without a terminal. Node is inside it, and
so is the agent; a project needs nothing installed for the window to open. (The commands the agent runs in a project,
`npm test` and the like, still need what the project needs.)

- A window is a project. The last project opens at the start; **File → Open Project…** chooses another; a project
  opened twice has one window.
- The window shows the agent's own page (`@clarity-js/agent/app`: a server on this computer alone, with a token of
  its own) and can show nothing else: the page runs without Node (sandbox, context isolation), may not go to another
  address or open windows, and is refused the camera, the microphone and whatever else a page can ask for. A link to
  the web opens in your browser.
- Keys are where the command line keeps them (the system keychain, or a file only you can read).

```sh
cd packages/clarity-agent-desktop
npm install                 # Electron
npm start -- /path/to/a/project
node build.mjs              # app/: the main process as one file, the panel as one script
node pack.mjs darwin-arm64 darwin-x64 win32-x64 linux-x64      # out/Clarity Agent-<system>/
```

## What has been tried, and what has not

- From the source and as the packed app, on Linux (x64) in Electron 45: it starts with a project, its window shows
  the panel, and the page has no Node in it (`npm run smoke`, and the test in `tests/packages/desktop.test.js`).
- The packed macOS app (Apple Silicon), signed ad hoc on a Mac, started the same way there and showed the panel.
- The packed Windows app was built and packed on Windows 11 (x64) and started there the same way: its window
  showed the panel, and the page had no Node in it. In a session with no desktop the GPU process gave up and the
  window was drawn without it; on the desktop itself it has been opened, and what it looks like there was not checked.
- With a real model and a real key it has not been tried in any of them.

## Not signed

`pack.mjs` makes apps that are not signed. On a Mac such an app runs after
`codesign --force --deep --sign - "Clarity Agent.app"`, and one downloaded from the web only once you allow it in
System Settings. To hand it to other people it has to be signed with a Developer ID and notarized by Apple (macOS),
and signed with a code-signing certificate (Windows): both are done on those systems, or by a pipeline that runs there,
with the owner's own certificates. `package.json` carries an electron-builder configuration for that (`dmg`, `nsis`);
it has not been run.
