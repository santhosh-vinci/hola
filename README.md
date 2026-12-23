# hola

Santhosh's corner of the internet: part studio, part training run. Vite and plain TypeScript, no framework, no backend.

- **Easel**: a small neural network, written by hand in `src/net.ts`, learns to copy the painting beside it. Visitors can paint on the original and it has to adapt.
- **Sketches**: line drawings with a temperature slider. Turn it up and the hand grows extra fingers.
- **Notebook**: notes in Leonardo-style mirror writing, read through a glass you move.
- **Records**: a turntable that shows what is playing, from the public ListenBrainz API. It checks every 45 seconds while the page is open.
- **Terminal**: an ASCII banner and real commands (`help` lists them). Moods like `vibe midnight` restyle the page by keyword matching, not a model.

## Make it yours

Everything personal is in `src/me.ts`:

- `paintings`: put images in `public/art/` and list them. They get their own wall, and the network learns to copy them.
- `projects`: a "Things I built" section appears once there is one.
- `listenbrainz`: your ListenBrainz username. The turntable stays quiet until it is set.
- `notes`, `links`: the notebook and the footer.

The introduction is in `index.html`. Colours are the variables at the top of `src/style.css`.

## Run

```sh
npm install
npm run dev
npm run build   # static site in dist/, works on any static host
```

The idea of a playful personal page came from [kishore280/home](https://github.com/kishore280/home). The code and design here are new.

## Hosting

`.github/workflows/pages.yml` builds and deploys to GitHub Pages on every push to the default branch. It needs one setting, once: **Settings → Pages → Source → GitHub Actions**.
