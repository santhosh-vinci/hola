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

## Run

```sh
npm install
npm run dev
npm run build   # static site in dist/, works on any static host
```

The idea of a playful personal page came from [kishore280/home](https://github.com/kishore280/home). The code and design here are new.

## Hosting

`.github/workflows/pages.yml` builds and deploys to GitHub Pages on every push to the default branch. It needs one setting, once: **Settings → Pages → Source → GitHub Actions**.
