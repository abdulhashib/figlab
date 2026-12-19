# Figlab website

A static website built from the Figma file **Figlab – Adaptive**
(frame "01–04 Header, hero & logos", 1920px desktop).
Plain HTML, CSS and vanilla JavaScript: no frameworks, no Node.js, no build step.

Built so far: **navigation**, **hero** (including the animated architecture
diagram), the **client-logo strip**, the **process section** ("From idea
to software that runs"), the **services section** ("We build software
that moves businesses forward"), the **engagements section** (four
full-screen slides starting with "Multi-year product partnerships"), the
**technology section** ("Our Technology" logo grid), the **team section**
("The people behind the software") and the **Laravel team story**
("Laravel team you can plug in", an auto-playing animation) and the
**founder letter** (quote from Mohammad Emran Hasan and the closing
"Let’s turn your idea into powerful software" call to action)), and the **footer**.

## What to upload

Upload the **contents of the `website` folder** to your hosting server:

```
website/                ← upload everything inside this folder
├── index.html
└── assets/
    ├── css/main.css    All styling
    ├── js/main.js      Navigation, mobile menu, AI switch
    ├── js/animations.js  Logo marquee, hero diagram, engagement slides,
    │                     technology field, Laravel team story, founder letter,
    │                     team strip, process steps
    ├── images/         Logo, icons and client logos exported from Figma
    └── fonts/          Self-hosted web fonts
```

You do not need to upload `README.md`, `CLAUDE.md`, `.gitignore` or the
`.git` folder.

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
  Let's Talk stays in the header on tablets and moves into the menu on phones.
- **Buttons:** on hover the arrow box turns green with a lime arrow; pressed,
  both parts turn green.
- **AI switch:** turns the AI service in the diagram on and off. It is a
  keyboard-accessible switch (`role="switch"`).
- **Diagram:** boots in ~2.3 s, then shows live request traffic. Hover a block
  or a legend chip (or tab to a chip) to see what that service does. The core
  layers spread apart as you scroll the hero away. It pauses when off-screen
  or in a background tab.
- **Footer:** team photo tinted brand green (the tint is part of the image
  files, so it looks the same in every browser), "Ask AI about Figlab"
  buttons that open Claude, Google AI Mode (Gemini), ChatGPT, Grok and
  Perplexity in a new tab with a question about Figlab already typed in,
  the "Your Laravel Partner" badge, and the Services, Company, Socials and
  Business Enquiry columns. The email and phone number are real links
  (`mailto:` and `tel:`). The footer has the id `contact`, so every
  "Let's Talk" button now scrolls to it. The Socials column links to Facebook,
  LinkedIn, X and GitHub. Figma also has a large
  FIGLAB wordmark layer that does not appear in the design's render, so it
  is left out.
- **Founder letter:** on desktop the section holds still for about one
  and a third screens of scrolling. As you scroll, the portrait rises out
  of the dark (fades in, zooms and drifts slightly) and the quote lights
  up word by word; scrolling back reverses it. The signature line draws in
  and the closing headline rises line by line the first time they are
  seen. The hold only happens when the whole panel fits on the screen;
  otherwise (and on tablets and phones) the words light up as the quote
  scrolls past, with the portrait dimmed behind the text. Reduced motion
  and no JavaScript show everything finished. **The quote is a sample**
  (marked "Sample quote" in Figma): replace it with Emran's own words
  before launch. The LinkedIn icon
  opens Emran's profile. The photo is the high-resolution one from the demo file,
  cropped to match Figma.
- **Laravel team story** ("Laravel team you can plug in"): a 13-second loop
  showing how a project lands. The project card drops in, a Technical Lead
  plugs in and scopes it, six specialists join, they build in parallel
  (pulses run along the wires), QA joins and it ships (the card turns dark
  green), then everyone drifts back. On desktop the tags move around the
  card with wires; on tablets and phones the specialists are chips under
  the card that light up as they join. The five step buttons jump to a
  phase and the round button pauses or plays. It pauses when off-screen or
  in a background tab. With reduced motion it does not play: it shows the
  shipped state, and the step buttons switch between still states. Without
  JavaScript the card and tags show still and the controls are hidden. The
  bottom row ("Let’s work together") comes from Figma; the demo file has
  no such row. Built from `PlugInStory.dc.html` without React or other
  libraries.
- **Team section:** a row of 16 slim portraits (design alternative A, chosen
  instead of the Figma "Team index"). One portrait is open; the others make
  room. Its name, role, LinkedIn link and number show below,
  plus one line of proof (`.team-row__proof` in the row) for the people who
  have one: so far Emran and Anis. The next person
  opens every 3 seconds while the row is on screen; it waits while you hover
  or use the keyboard, and the round button pauses it. On desktop, hover,
  click or use the arrow keys. On tablets and phones the row swipes sideways
  and a tap opens a portrait. With reduced motion nothing plays by itself.
  Without JavaScript the team shows as a plain list with photos and links.
  Three people without a photo show their initials. **LinkedIn links are
  still missing** for Mazharul Amin Mridha, Md. Rakibul Islam, Abdullah Al
  Mamun, Md Zahidul Islam and Md. Golam Rabbi: see the comment in their rows
  in `index.html`. Everything below the row fills in from those rows.
- **Search engines:** a block of structured data (JSON-LD) in the head of
  `index.html` says who Figlab is: address, founders and profiles. Change it
  whenever the footer's contact details or the founders' roles change.
- **Technology section:** 34 technology logos in a 7 × 5 grid (5 columns on
  phones). Choosing a category (Front-End, Back-End, Infrastructure, AI,
  Database) lights those logos up in their brand colours and dims the rest;
  hovering a logo shows its name. While idle, one logo at a time glows in its
  brand colour, and a soft lime light follows the pointer. Without
  JavaScript the full grid shows (hover still works) and the category chips
  are hidden. Logos are inline SVG (Simple Icons, CC0; the marks are
  trademarks of their owners). "Learn more" points to `#contact` until a
  technology page exists.
- **Engagements section:** four full-screen slides (Product partnerships,
  Technical review, Senior engineers, Migrations). On screens at least 768px
  wide and 520px tall the section pins and scrolling steps through the
  slides: each new photo opens from the lime grid line and the headline
  rises word by word; scrolling stops on the nearest slide. The top bar shows
  progress, and clicking a name (or ←/→) jumps to it. Phones, short windows,
  reduced motion and no JavaScript get one full-screen slide per engagement
  with the text at the bottom. Built without GSAP (the developer file used
  it); everything runs from `assets/js/animations.js`.
- **Services section:** three services (Fractional CTO, Embedded Product
  Team, Product Launchpad). On desktop the section stays pinned while you
  scroll, and scrolling moves through the three services; clicking a name or
  pressing ↑/↓ jumps to it. On tablets and phones the names sit above the
  chosen service. Without JavaScript all three are shown one after another.
  Photos are served as AVIF/WebP in four sizes, so phones download small files.
- **Selected work section:** one project at a time, with small pictures to
  choose from. The next project opens every 5 seconds while the section is on
  screen; it waits while the pointer is on the pictures. Choosing a project
  (click, arrow keys, or a sideways swipe on touch screens) or the round
  button pauses it. **To add a project:** copy one `<li class="work-slide">`
  in `index.html` and change the images, name and line of text; the small
  picture and the dot appear by themselves. Export each image square or 4:3
  with the laptop in the middle (the picture fills the screen height, so tall
  windows show more of it), 320, 640, 1024 and up to 2048 wide, as AVIF and
  WebP, named `work-<project>-<width>`. Off-centre laptops get
  `work-focus-low` or `work-focus-left` on the `<img>`. The button says "Start a project" until a
  Portfolio page exists (Figma: "View all works"). With reduced motion it
  does not play; without JavaScript all projects are listed.
- **Process section:** one picture tells the story in five steps: loose notes
  (Discover) line up as a system plan (Architect), become an app window
  (Build), go live (Launch) and are looked after (Operate). It plays by
  itself while it is on screen and waits while the pointer is on it. Clicking
  a step (or ←/→, Home, End) shows that step and pauses; the round button
  plays and pauses. Change the speed with `--process-step-time` in `main.css`
  (default 6s per step). The small words in the picture are the
  `.process-block` spans in `index.html` (one word for step 1, one for
  step 2); keep them to about six letters so they fit on phones. With reduced
  motion it does not play; without JavaScript all five steps are listed.
  The section fills the whole screen height; on screens too short for its
  content (most phones) it grows instead.
- **Client logos:** the row scrolls slowly in a seamless loop and pauses while
  the pointer is over it. Change the speed with `--clients-speed` in
  `main.css` (time for one full loop; default 45s). To add or remove a logo,
  edit the `<ul class="clients__list">` in `index.html` and give the image a
  height class like the others (`.client-logo--…` in `main.css`).
- **Full-screen sections:** Process, Selected work, Technology, Team and Laravel team fill the
  visible screen (class `section--screen`). On desktop the logos, portraits
  and team diagram also shrink or grow with the window height. Where the
  content needs more room (phones, very short windows) the section grows.
- **Reduced motion:** visitors with "reduce motion" turned on see the finished
  diagram with no traffic, a still logo row they can scroll sideways, and no
  transitions.
- If JavaScript fails, all text, links and buttons still show and work; the
  diagram is missing and the logos show as a still, scrollable row.

## After changing CSS or JavaScript

The style and script links in `index.html` and `privacy.html` end in a
version, for example `main.css?v=2026-12-19-1`. Change it on every link in
both pages whenever you change those files, so returning visitors load the
new ones instead of the copies saved in their browser.

## Layout sizes

Breakpoints and type sizes follow the Figma page "03 — Interactions &
developer handoff":

| Width | Layout |
|---|---|
| 1280px and up | The 1920 design scaled as a whole (smaller at 1280/1440, larger at 2560/3840) |
| 768–1279px (tablet) | Menu button + Let's Talk in the header; hero stacks; 32px margins |
| 320–767px (mobile) | Single column; Let's Talk inside the menu; 20px margins (16px at 320) |

Text sizes come from the handoff page's fluid type table, so they adjust
smoothly between these widths.

## Building new sections

`CLAUDE.md` lists the rules: shared text-style classes named after the Figma
styles (`.text-display`, `.text-h2`, `.text-caption` …), color and spacing
tokens, `.section`, `.section-head`, `.button` and `.tag`. New sections reuse
these, so font sizes and breakpoints are never redefined per section.

## Still to do

- **Privacy policy (`privacy.html`) is a draft.** It isn't linked yet and
  asks search engines not to list it. To finish: confirm the highlighted
  details (`legal__todo`), remove the highlights, the draft notice and the
  `noindex` line, then uncomment the Privacy Policy link in the footer of
  both pages. Update it before adding analytics, a form or embedded videos.
- **Header and footer are copied** into `index.html` and `privacy.html`:
  change both files together.
- **Hidden links:** Portfolio, About and Blog are commented out in the menu
  and footer of `index.html` (search for "Page not built yet") because those
  pages don't exist. Once a page is ready, uncomment its links and set the
  `href`. The hero button "See our services" was "View our work" in Figma:
  change it back when the Portfolio page exists.
- **Services / Technologies** show a "+" in the design, which
  suggests drop-down menus. Their contents are not in the design yet, so they
  are plain links for now.
- **Logo strip motion is an interpretation.** Figma shows a still row that
  runs past the right edge, with a white fade over the first logo; the
  scrolling loop is inferred from that. The design's sixth cell (a second
  Studio Metrodesk, cut off at the frame edge) is not repeated; the loop
  shows the five different logos.
