# hola

Santhosh's page: one scroll, one thin line, and a painting. Vite and plain TypeScript, no framework, no backend.

The look comes from a watercolour of birds on power lines. `src/scroll.ts` is one small loop that every scroll effect hangs off; `src/page.ts` holds the opening, the text and the walker. Visitors who ask for reduced motion get the same page, still.

- **Painting**: a small neural network, written by hand in `src/net.ts`, copies the painting while you watch. Scrolling opens it to the full screen and slides the original over it. Visitors can paint on the original and the network follows. The caption's top edge is its real loss curve.
- **Attention**: point at a word under the painting and wires run to the words it leans on. The weights are set by hand in `src/attention.ts`; change them with the sentence.
- **Weights**: the strip at the very end is the network itself, one square for each of its 3,643 weights, still learning.
- **Work**: projects from `src/me.ts`, each beside a toy version of its idea (`src/work.ts`).
- **Tools**: the drifting logos under Work are the list in `src/stack.ts`.
- **Birds**: `src/wires.ts`. They leave when the pointer comes close, and come back.
- **Gallery**: every picture from Drive, pegged to a wire that scrolling pulls past.
- **Sketches**: line drawings with a temperature slider. Turn it up and the hand grows extra fingers.
- **Listening**: what is playing, from the public ListenBrainz API, checked every 45 seconds.
- **Notes**: a pixelled Mona Lisa (public domain) at a mirror. Slide across to walk her into it. One note at a time beside her.
- **Terminal**: an ASCII banner and real commands (`help` lists them). Moods like `vibe midnight` restyle the site by keyword matching, not a model.
- **The small man on the line** walks as far as you have read. The marks are the menu. A dinosaur is close behind; tap it to see what it really is. The list is in `src/chase.ts`. The dinosaur is Chromium's own, under its BSD licence (`public/licenses/chromium.txt`).

## Make it yours

Everything personal is in `src/me.ts`:

- `paintings`: put images in `public/art/` and list them. They join the gallery, and the network learns to copy them.
- `projects`, `stack`: the Work section. It hides when there are none.
- `listenbrainz`: your ListenBrainz username. The record stays quiet until it is set.
- `notes`, `links`: the notes and the top corner.

The logo is `public/logo.png`. Colours are the variables at the top of `src/style.css`.

## Write a post

Add a Markdown file to `posts/`. Its file name becomes the address, and the site publishes it when you commit.

```md
---
title: Why I paint wires
date: 2026-12-31
link: Why wires
near: gallery
---

First paragraph.
```

`near` decides which part of the page the small link sits in: `about`, `work`, `gallery`, `sketches`, `listening` or `notes` (`about` if left out). `link` is that link's text; without it the title is used. Pictures for a post go in `public/blog/` and are written as `![what it shows](./name.jpg)`.

## Pictures from Google Drive

`scripts/drive.mjs` runs in the deploy, every hour and on every push. It reads one private Drive folder through a read-only service account, makes small WebP copies without metadata, and adds the gallery. Each subfolder is a section, newest picture first. File name → title, Drive description → caption. Put a number first (`1 Paintings`) to choose the order. Videos work too: `scripts/video.mjs` converts each one once (at most 1280 px, first three minutes, 600 MB in all).

Two repository secrets turn it on: `GDRIVE_LOGIN` (the line printed by `scripts/drive-setup.sh`) and `GDRIVE_FOLDER` (the folder's link). Without them the site builds with no gallery. No key is stored anywhere: Google trusts this repository's own GitHub token (Workload Identity Federation). The run logs are public, so the script prints counts only.

The calendar under the pictures uses the day each was made: the camera's date, else a date in the file name, else the oldest date Drive has. The one under the introduction is the public GitHub contribution calendar, saved by `scripts/github.mjs` in the same hourly run. The one under the record counts songs per day (`scripts/listens.mjs`), and the page adds newer ones as they arrive.

GitHub pauses scheduled runs after 60 days without a commit; the Actions tab has a button to turn them back on.

## Run

```sh
npm install
npm run dev
npm run build   # static site in dist/, works on any static host
```

The idea of a playful personal page came from [kishore280/home](https://github.com/kishore280/home). The code and design here are new.

## Hosting

`.github/workflows/pages.yml` builds and deploys to GitHub Pages. Best setting: **Settings → Pages → Source → GitHub Actions**. With "Deploy from a branch" GitHub also publishes the raw source on each push, so the workflow waits for that and deploys after it.
