# bhatiajay.com

Personal site, styled as a shell. Visitors click a section or type its name; the
section prints into the terminal. Static HTML/CSS/JS with no build step, served by
GitHub Pages (`CNAME` → www.bhatiajay.com).

## Files

- `index.html`: the intro, the prompt, and every section's content inside `#store`.
  Edit content here. Without JavaScript, `#store` shows as a plain page.
- `style.css`: colour tokens at the top (dark is the default; `[data-theme="light"]`
  overrides), then layout for the intro, sections, prompt and the tmux-style bar.
- `script.js`: the shell. Commands, aliases and help text are near the top
  (`SECTIONS`, `CLIPS`, `LINKS`, `ALIAS`, `HELP`, `CMDS`).
- `favicon.svg`: tab icon.
- `404.html`: GitHub Pages serves this for paths with no file, such as `/projects`.
  It forwards to `/?p=projects`; `index.html` puts `/projects` back in the address bar
  and the shell opens that section.
- `assets/files/JayBhatiaResume.pdf`: the resume linked from the site.
- `assets/images/og.jpg`: the link-preview image (a screenshot of the intro).
- `assets/videos/`: piano, guitar and wrestling clips with matching `.jpg` poster frames.
  Clips load only when played.

## Adding a section

1. Add `<section id="name" data-cmd="name">…</section>` inside `#store` in `index.html`.
2. Add `'name'` to `SECTIONS` (and a line to `HELP`) in `script.js`.
3. Add a link to the `ls` menu and the bottom bar in `index.html`.

## Run locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly also works.
`http.server` does not serve `404.html`, so section links like `/projects` only work
on GitHub Pages (or a local server that falls back to `404.html`).

Commands to try: `help`, `ls`, `projects`, `cat experience`, `play piano`,
`open github`, `theme`, `all`, `clear`. Tab completes; ↑ and ↓ recall history.
Each section has its own URL, such as `/projects`, and the back button steps through
the sections you opened. Old links like `/#projects` still work.
