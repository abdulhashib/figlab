# Figlab website

A static website built from the Figma file **Figlab – Adaptive**
(frame "01–04 Header, hero & logos", 1920px desktop).
Plain HTML, CSS and vanilla JavaScript: no frameworks, no Node.js, no build step.

Built so far: **navigation** and **hero** (including the animated architecture diagram).

## What to upload

Upload the **contents of the `website` folder** to your hosting server:

```
website/                ← upload everything inside this folder
├── index.html
└── assets/
    ├── css/main.css    All styling
    ├── js/main.js      Navigation, mobile menu, AI switch
    ├── js/animations.js  Hero diagram animation
    ├── images/         Logo and icon SVGs exported from Figma
    └── fonts/          Self-hosted web fonts
```

You do not need to upload `README.md`, `.gitignore` or the `.git` folder.

## Preview locally

From inside the `website` folder, run:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Stop the server with `Ctrl + C`.

(A local server is recommended over double-clicking `index.html`, because
browsers restrict local fonts when a page is opened straight from disk.)

## Upload to your hosting server

1. Connect with your host's File Manager, or an FTP/SFTP app such as
   FileZilla or Cyberduck.
2. Open the web root folder (usually `public_html`, `www` or `htdocs`).
3. Upload `index.html` and the whole `assets` folder, keeping the folder
   structure exactly as it is.
4. Visit your domain. All paths are relative, so the site also works in a
   subfolder (for example `example.com/figlab/`).

## Fonts

All three fonts are self-hosted from `assets/fonts/` (Latin character set),
so the site makes no requests to Google or any other outside service.
All are free to use under the SIL Open Font License.

| Font | Used for | File |
|---|---|---|
| Host Grotesk | Logo, navigation, headline, buttons | `host-grotesk-latin.woff2` |
| Instrument Sans | "AI-enabled" line, intro paragraph | `instrument-sans-latin.woff2` |
| JetBrains Mono | Diagram labels, status line, legend | `jetbrains-mono-latin.woff2` |

## Behavior

- **Navigation:** full menu from 1280px wide. Below that, a menu button opens
  a panel (closes with Escape, by picking a link, or by clicking outside).
- **AI switch:** turns the AI service in the diagram on and off. It is a
  keyboard-accessible switch (`role="switch"`).
- **Diagram:** boots in ~2.3 s, then shows live request traffic. Hover a block
  or a legend chip (or tab to a chip) to see what that service does. The core
  layers spread apart as you scroll the hero away. It pauses when off-screen
  or in a background tab.
- **Reduced motion:** visitors with "reduce motion" turned on see the finished
  diagram with no traffic, and no transitions.
- If JavaScript fails, all text, links and buttons still show and work; only
  the diagram is missing.

## Layout sizes

The Figma file has a 1920px desktop frame only, so smaller layouts were inferred:

| Width | Layout |
|---|---|
| 1280px and up | Design layout; type and spacing scale down from the 1920 values |
| 1200–1279px | Same, with the menu button instead of the full navigation |
| Below 1200px | Hero stacks: text first, diagram below |
| Below 768px | Smaller text, squarer diagram |
| Down to 320px | No horizontal scrolling |

## Still to do

- **Link targets:** the navigation and buttons point to `#services`,
  `#technologies`, `#portfolio`, `#about`, `#process`, `#blog` and `#contact`.
  Those sections are not built yet, so the links do not go anywhere until they
  are added (or until you replace the links with real page URLs).
- **Services / Technologies / Portfolio** show a "+" in the design, which
  suggests drop-down menus. Their contents are not in the design yet, so they
  are plain links for now.
- The **client-logo strip** below the hero ("Powering digital products for
  ambitious businesses") is part of the same Figma frame but was left out,
  because only the nav and hero were requested.
