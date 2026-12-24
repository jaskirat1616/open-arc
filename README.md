# Open Arc

Open Arc is a desktop browser for macOS, Windows, and Linux. Tabs live in Spaces, pages can sit side by side, and the start page opens on an original landscape.

![Open Arc start page with the valley wallpaper and Spaces sidebar](assets/start-page.jpg)

[Website](https://jaskirat1616.github.io/open-arc/) · [Download 1.1.1](https://github.com/jaskirat1616/open-arc/releases/tag/v1.1.1) · [Desktop checks](https://github.com/jaskirat1616/open-arc/actions/workflows/desktop.yml) · [MIT license](LICENSE)

## What it does

- **Spaces.** Keep separate sets of tabs. Click a Space name to change its color and type. Switch Spaces with ⌘1–9 or Ctrl+1–9.
- **Favorites and Today.** Pin sites you return to. Everyday tabs stay in Today until you close them or they move to the Archive.
- **Split view.** Compare two pages in one window. Press ⌘\\ or Ctrl+\\.
- **Command bar.** Press ⌘T or Ctrl+T to open a tab, or ⌘K / Ctrl+K to search from the current tab. Type an address or a search.
- **Discover.** Choose a wallpaper and browse the bundled collections. The three landscapes ship with the app and work offline.
- **Library.** History, Archive, Notes, Jam, and Boosts stay in the browser. Notes are plain documents. A Jam board holds sketches and stickies. A Boost restyles pages Open Arc draws itself, such as the Wikipedia reader.
- **Little Arc.** Open a smaller window with ⌘⇧N or Ctrl+Shift+N.
- **Profiles.** Each profile keeps its own tabs, search engine, and appearance on this computer.

![A Wikipedia article open in Open Arc](assets/article.jpg)

![Split view with a Wikipedia article and GitHub](assets/split-view.jpg)

## Download

| System | File | Notes |
| --- | --- | --- |
| macOS, Apple silicon | [Open-Arc-1.1.1-macOS-arm64.zip](https://github.com/jaskirat1616/open-arc/releases/download/v1.1.1/Open-Arc-1.1.1-macOS-arm64.zip) | Unzip and move Open Arc to Applications. |
| Windows, x64 | [Open-Arc-1.1.1-Windows-x64.exe](https://github.com/jaskirat1616/open-arc/releases/download/v1.1.1/Open-Arc-1.1.1-Windows-x64.exe) | Run the installer. You can choose the install folder. |
| Linux, x64 | [Open-Arc-1.1.1-Linux-x64.AppImage](https://github.com/jaskirat1616/open-arc/releases/download/v1.1.1/Open-Arc-1.1.1-Linux-x64.AppImage) | Mark the file executable, then open it. Some distributions need FUSE. |
| Other systems | Source | Build with Node.js 24 and npm. |

Checksums are in [SHA256SUMS.txt](https://github.com/jaskirat1616/open-arc/releases/download/v1.1.1/SHA256SUMS.txt).

This is an early release. The macOS build uses a local ad hoc signature and is not notarized by Apple. The Windows build has no publisher certificate. Your system may warn before launch. Updates are manual. Build from source if you prefer not to run an unsigned app.

## Use it

1. Open a tab and type a search or an address.
2. Choose Google, DuckDuckGo, or Bing in Search settings. The choice is saved with the profile.
3. Use Discover to change the wallpaper.
4. Drag Today tabs into folders or onto another Space.
5. Open Stage to compare tabs in a split.
6. Hide the tabs and toolbar with the button beside More, or with ⌘⇧F / Ctrl+Shift+F. Move the pointer to the top edge to show them briefly. Click again to keep them visible.

Inactive Today tabs move to the Archive after 12 hours. Favorites and pinned tabs stay. Change the timer in Archive, including Never.

Remote search suggestions are off by default. If you turn them on, eligible typed text is sent to Google, even when another search engine is selected. A submitted search goes to the engine you chose.

## Keyboard shortcuts

Press `?` in the browser to open this list.

| Action | macOS | Windows and Linux |
| --- | --- | --- |
| Command bar in a new tab | ⌘T | Ctrl+T |
| Command bar in the current tab | ⌘K | Ctrl+K |
| Address bar | ⌘L | Ctrl+L |
| Find in page | ⌘F | Ctrl+F |
| Reload | ⌘R | Ctrl+R |
| Hide or show tabs and toolbar | ⌘⇧F | Ctrl+Shift+F |
| Show or hide the sidebar | ⌘S | Ctrl+S |
| Close tab | ⌘W | Ctrl+W |
| Reopen the last closed tab | ⌘⇧T | Ctrl+Shift+T |
| Next tab | Ctrl+Tab | Ctrl+Tab |
| Previous tab | Ctrl+Shift+Tab | Ctrl+Shift+Tab |
| Split view | ⌘\\ | Ctrl+\\ |
| Little Arc | ⌘⇧N | Ctrl+Shift+N |
| Copy the current address | ⌘⇧C | Ctrl+Shift+C |
| Screenshot | ⌘⇧S | Ctrl+Shift+S |
| Zoom in | ⌘+ | Ctrl++ |
| Switch Space | ⌘1–9 | Ctrl+1–9 |
| Shortcut list | ? | ? |

## Build from source

Use Node.js 24 LTS or newer, with npm.

```sh
npm ci
npm run desktop
```

On a Mac you can also double-click `Open Arc.command`. The first launch installs dependencies and builds the interface.

The launcher builds the static Next.js interface when needed. Electron serves those files inside its own session and does not start a local web server. The internal address keeps storage from the earlier launcher. On first launch, if the default origin has no saved Open Arc data, the app checks the older fallback ports and copies the first matching profile store.

| Command | Result |
| --- | --- |
| `npm run desktop` | Build if needed and open the desktop app |
| `npm run check` | Lint, unit tests, production build, and a desktop test |
| `npm run package` | Unpacked app for this computer |
| `npm run dist` | Installer or archive for this operating system, under `release/` |

`npm run check` uses a disposable profile and a local web server. On Linux CI the desktop test runs under `xvfb-run -a npm run test:desktop`. The Desktop workflow builds on macOS, Windows, and Linux. It does not need publishing credentials.

## Privacy

Profile data, history, notes, and session backups stay on the device. Open tabs stay loaded until you close them, archive them, or switch away from the profile. Profiles share the computer account. They are not separately encrypted.

Downloads use the system save dialog. Sites can ask for the camera or microphone, and Open Arc asks you before allowing either.

Open Arc has not had an independent security review. Avoid sensitive browsing until it has. There are no automatic security updates.

## Report a problem

Open an issue with the operating system version, the Open Arc version, and the steps that reproduce the problem. Leave private browsing data out of public issues.

Made by [Jaskirat Singh](https://x.com/home).
