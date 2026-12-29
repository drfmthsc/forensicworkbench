# Forensic Medicine Workbench

*Medico-legal practice, step by step*

Static site. No build step, no dependencies. Open `index.html` in a browser to view it.

```
site/
├── index.html                                       the register (landing page)
├── licence.html                                     copyright, licence, citation formats
├── medico-legal-care-sexual-violence-survivor.html  FMT-01
├── safe-evidence-sequencer.html                     FMT-02
├── mlr-recall.html                                  FMT-03
├── consent-study-notes.html                         FMT-04
├── seal.png                                         emblem, dark ink (light pages)
├── seal-light.png                                   emblem, pale ink (MLR-Recall's dark page)
├── seal-card.jpg                                    link-preview image for shared URLs
├── LICENSE.md
├── README.md
└── .nojekyll

All files sit flat — no folders. This matches the live repo. If you ever introduce a
folder, update the `href` values in index.html AND the `path` values in licence.html
together, or the links break.
```

## Adding a new resource

1. Put the `.html` file in the repo root. Use a lowercase, hyphenated filename.
2. Open `index.html` and find the `<script>` block near the bottom. The home page is built
   from three lists there: `MODULES` (every tool), `SECTIONS` (the collections and their
   order) and `FEATURED` (the three "start here" cards). Add one entry to `MODULES`:

```js
{
  ref:    "FMT-31",              // permanent catalogue number: never renumber or reuse
  type:   "Interactive drill",   // what kind of resource it is
  accent: "moss",                // spine colour: clay | teal | moss | slate | seal | gold
  scope:  "5 scenarios",         // small line at the foot of the card
  title:  "Title of the resource",
  blurb:  "One or two sentences on what it does.",
  chips:  ["Topic", "Topic", "Topic"],   // or [] for none
  href:   "your-file.html",
  action: "Start the drill",     // link text, written as an action
  fmt:    ["quiz"],              // filters: 3d | sim | quiz | notes | tool
  aud:    ["mbbs", "pg"],        // filters: mbbs | pg | faculty | clinician
  hi:     false,                 // true if a Hindi version exists
  keys:   "extra search words, synonyms, old and new section numbers"
}
```

3. Add its `ref` to one collection's `refs` list in `SECTIONS`. The position in that list
   is the position on the page. A tool left out of every collection still appears (in
   the last one) and the browser console warns you.

Counts, filters, the A to Z list, search, the jump bar, structured data for search
engines and the hand-lens tour all update on their own. Open the page with the browser
console showing: a self-check reports duplicate refs, missing fields or unknown refs.

To reorder tools, reorder the `refs` lists in `SECTIONS`. To reorder collections, reorder
`SECTIONS`. To change the "start here" cards, edit `FEATURED`. Never change a tool's
`ref`: citations and the licence page use it.

Search terms and filters are kept in the address (`?q=hanging`, `?f=3d&hi=1`), so a
filtered view can be shared as a link.

## Before you publish

Two things to set:

1. **`licence.html`** — `SITE_URL` is set to `https://drfmthsc.github.io/Website`. Update it
   if you rename the repo. Set `YEAR` too if the year of publication is not the current year.
2. Nothing else — the licence is **CC BY-NC-ND 4.0** across both resources. See `LICENSE.md`
   for the places to edit if you ever change it.

## Publishing

Any static host works, since there is no server-side code:

- **GitHub Pages** — push the contents of `site/` to a repo, then Settings → Pages → deploy
  from the `main` branch, root folder.
- **Netlify / Cloudflare Pages** — drag the `site/` folder onto the dashboard.
- **Institutional web server** — copy `site/` into the web root.

Fonts load from Google Fonts, so the first view needs a connection. Everything else, including
the drill's scoring and certificate, runs offline in the browser.

## Notes

- The module files are unchanged from the originals except for their `<title>` tags, which now
  end in `· Forensic Medicine Workbench` so tabs and bookmarks read consistently. Each file still
  carries its own manifest and home-screen name; say the word if you want those aligned too.
- The site is responsive, respects `prefers-reduced-motion`, and prints cleanly.
- Section references in the resources follow BNS / BNSS / BSA, 2023. If the statute changes,
  the module files are the place to update, not the register.
- Citation formats are generated from `CITE_ITEMS` in `licence.html`. When you add a module
  to the register, add it there too so people can cite it directly.
- Design tokens (the `:root` block) are duplicated in `index.html` and `licence.html`. Each
  page is self-contained, like the modules. Change a colour in one, change it in both.
- `seal.png` is the emblem with its parchment background keyed out, so it tints against the
  page rather than sitting on a beige square. It is used twice over:
  - On `index.html` as the masthead emblem, in its own grid column so no text can cross it.
    Size and strength are the `.mast-grid` column width and the `opacity` on `.seal`
    (currently `.46`; `.72` at 92px on phones, where it sits above the title).
  - On each resource as a small logo top-right (`.wb-logo`), linked back to `index.html`.
    Below 760px it drops above the heading instead. Hidden when printing.
  - MLR-Recall is dark-themed, so it uses `seal-light.png` — the same emblem with the ink
    recoloured pale. Dark ink would be invisible there.
- `seal-card.jpg` is the original emblem on its parchment, used only by the `og:image` tag.
  It is what appears when the site link is shared on WhatsApp, Slack or social media.
