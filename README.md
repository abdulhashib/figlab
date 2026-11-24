# Website

A static website built with plain HTML, CSS and vanilla JavaScript.
No frameworks, no Node.js, no build step: the files in this folder are exactly
what gets uploaded to the server.

## Structure

```
website/
├── index.html          Home page
├── about.html          About page
├── services.html       Services page (includes tabs + accordion examples)
├── assets/
│   ├── css/main.css    Shared styling: colors, fonts, spacing, layouts, components, responsive rules
│   ├── js/main.js      Behavior: navigation, mobile menu, tabs, accordions
│   ├── js/animations.js  Scroll reveal, scroll effects and animation triggers
│   ├── images/         Images, icons and exported Figma assets
│   └── fonts/          Locally hosted fonts (where licensing permits)
└── README.md
```

## Local preview

From inside this `website` folder, run:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Stop the server with `Ctrl + C`.

(Python 3 ships with macOS developer tools and most Linux systems. You can also
open `index.html` directly in a browser, but a local server behaves more like
real hosting.)

## Uploading to your hosting server

1. Connect to your host with FTP/SFTP (e.g. FileZilla, Cyberduck) or the host's
   File Manager.
2. Open the web root folder (often `public_html`, `www` or `htdocs`).
3. Upload the **contents** of this `website` folder: the `.html` files and the
   `assets` folder. Keep the folder structure as it is.
4. You do not need to upload `README.md`, `.gitignore` or the `.git` folder.

All links and asset paths are relative, so the site also works if it is placed
in a subfolder (e.g. `example.com/site/`).

## Working on the site

- **New page:** copy an existing page (e.g. `about.html`), change its `<title>`,
  description and content, then add a link to it in the `<nav>` of every page.
  Set `aria-current="page"` on that page's own nav link.
- **Colors, fonts, spacing:** edit the variables at the top of
  `assets/css/main.css` (section "Design tokens").
- **Local fonts:** put `.woff2` files in `assets/fonts/` and uncomment the
  `@font-face` block at the top of `main.css`.
- **Scroll animations:** add `data-animate="fade-up"` to any element. Options:
  `fade-up`, `fade-down`, `fade-left`, `fade-right`, `zoom-in`. Add
  `data-animate-delay="200"` for a delay in milliseconds, or
  `data-animate-repeat` to replay it each time it scrolls into view.
  Animations are skipped for visitors who have "reduce motion" turned on.
- **Tabs / accordions:** see the markup in `services.html`. Use
  `data-accordion="single"` to allow only one open item at a time.

## Version control

The project uses Git:

```bash
git status
```

```bash
git add -A && git commit -m "Describe the change"
```
