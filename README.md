# Open Arc

A desktop browser for macOS, Windows and Linux. Organize tabs in Spaces, compare pages in split view, and open a fresh Discover page with original landscapes.

![Open Arc with the valley wallpaper, search and Spaces sidebar](assets/browser-preview.webp)

[Download 1.1.1](https://github.com/jaskirat1616/open-arc/releases/tag/v1.1.1) · [Desktop checks](https://github.com/jaskirat1616/open-arc/actions/workflows/desktop.yml) · [MIT license](LICENSE)

## Getting started

- Type an address or search term on the start page. Choose Google, DuckDuckGo, or Bing in **Search settings**.
- Open **UI resources** to filter design tools by category, select references, and copy a Markdown brief for an AI agent or teammate. With nothing selected, **Copy for agent** copies the filtered list. No agent is contacted.
- Tabs use site-provided icons, decoded inside each web page. When a site blocks its icon, Open Arc shows a local fallback.
- Choose **Discover** to browse collections or pick a wallpaper. The backgrounds are bundled for offline use.
- Click the arrow-in-panel button next to **More** to hide the top tabs and toolbar. Move the pointer to the top edge to reveal them temporarily. Click the button again to keep them visible. The choice stays with your profile.
- Use **Stage** to compare tabs in a split. Drag Today tabs into folders or onto another Space. Change Space colors and typography by clicking its name.
- Open the Library for History, Archive, Notes, Jam and Boosts. Inactive Today tabs move to the Archive after 12 hours by default. Change the timer in Archive, including Never.

| Action | macOS | Windows and Linux |
| --- | --- | --- |
| New tab and command bar | ⌘T | Ctrl+T |
| Command bar in the current tab | ⌘K | Ctrl+K |
| Address bar | ⌘L | Ctrl+L |
| Hide or show tabs and toolbar | ⌘⇧F | Ctrl+Shift+F |
| Toggle sidebar | ⌘S | Ctrl+S |
| Close / reopen tab | ⌘W / ⌘⇧T | Ctrl+W / Ctrl+Shift+T |
| Next / previous tab | Ctrl+Tab / Ctrl+Shift+Tab | Ctrl+Tab / Ctrl+Shift+Tab |
| Find in page | ⌘F | Ctrl+F |
| Split view | ⌘\ | Ctrl+\ |
| Screenshot | ⌘⇧S | Ctrl+Shift+S |
| Little Arc | ⌘⇧N | Ctrl+Shift+N |
| Switch Space | ⌘1–9 | Ctrl+1–9 |

## Build from source

Use Node.js 24 LTS or newer with npm. Run these commands in the project directory.

```sh
npm ci
npm run desktop
```

The launcher builds the static Next.js interface as needed. Electron serves bundled assets inside its own session. It starts no local web server. The address used internally preserves storage from the earlier launcher. On first launch, if the default origin has no saved Open Arc keys, the app checks the legacy fallback ports in ascending order and copies the first matching profile store.

`npm run check` runs lint, unit tests, a production build with TypeScript, and an Electron test with a disposable profile and local web server. Linux CI uses `xvfb-run -a npm run test:desktop` for the final step. Use `npm run package` to create an unpacked app or `npm run dist` to generate packages for your host OS under `release/`. The workflow builds on each native OS. No publishing credentials are required.

## Privacy and release status

Profile data, history, notes and session backups stay on the device. Open tabs stay loaded until closed, archived or switched out of the profile. Profiles share your operating system account. They do not encrypt data separately. Remote suggestions are off by default. Enabling them sends eligible typed text to Google, including when another search engine is selected. Submitted searches go to your chosen engine. Downloads use a native save dialog.

This is an early open-source release. It has no automatic security updates. Install new releases manually. The macOS build uses a local ad hoc signature and has no Apple notarization. Windows builds have no publisher certificate. Operating systems may warn or block launch. Build from source if you prefer. Avoid sensitive browsing until the browser has undergone independent security review.

Please report problems with the OS version, Open Arc version and reproduction steps. Keep private browsing data out of public issues.

[Made by Jaskirat Singh](https://x.com/home)
