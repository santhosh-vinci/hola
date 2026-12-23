# hola

Santhosh's corner of the internet: part studio, part training run. Vite and plain TypeScript, no framework, no backend.

The way in is a pixel-art studio (`src/studio.ts`). Click an object and a small bearded man walks over and opens that room. Each room has its own address (`#easel`, `#records`…), and Esc goes back.

- **Easel**: a small neural network, written by hand in `src/net.ts`, learns to copy the painting beside it. Visitors can paint on the original. The easel in the studio shows the same canvas.
- **Sketches**: line drawings with a temperature slider. Turn it up and the hand grows extra fingers.
- **Records**: a turntable that shows what is playing, from the public ListenBrainz API, checked every 45 seconds.
- **Notebook**: notes in Leonardo-style mirror writing, read through a glass you move.
- **Terminal**: an ASCII banner and real commands (`help` lists them). Moods like `vibe midnight` restyle the site by keyword matching, not a model.

## Make it yours

Everything personal is in `src/me.ts`:

- `paintings`: put images in `public/art/` and list them. They get their own room, and the network learns to copy them.
- `projects`: a Projects room appears once there is one.
- `listenbrainz`: your ListenBrainz username. The turntable stays quiet until it is set.
- `lines`: what you say in the studio.
- `notes`, `links`: the notebook and the footer.

The logo is `public/logo.png`. Colours are the variables at the top of `src/style.css`.

## Pictures from Google Drive

`scripts/drive.mjs` runs in the deploy, every hour and on every push. It reads one private Drive folder through a read-only service account, makes small WebP copies without metadata, and adds a Gallery room. Each subfolder is a section, newest picture first. File name → title, Drive description → caption. Put a number first (`1 Paintings`) to choose the order.

Two repository secrets turn it on: `GDRIVE_LOGIN` (the line printed by `scripts/drive-setup.sh`) and `GDRIVE_FOLDER` (the folder's link). Without them the site builds with no gallery. No key is stored anywhere: Google trusts this repository's own GitHub token (Workload Identity Federation). The run logs are public, so the script prints counts only.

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
