/** Everything personal lives here. Empty lists hide their section. */
export const me = {
  links: [{ label: 'GitHub', href: 'https://github.com/santhosh-vinci' }, { label: 'LinkedIn', href: 'https://www.linkedin.com/in/santhosh-davinci' }] as { label: string; href: string }[],

  // Your ListenBrainz username. The record stays quiet until this is filled in.
  listenbrainz: 'sandy_vinci01',

  // Photos or scans of real paintings. Put files in public/art/ and list them, e.g.
  // { src: './art/blue-door.jpg', title: 'Blue door', note: 'Gouache, 2026' }
  // Pictures from Google Drive need nothing here: scripts/drive.mjs brings them in.
  // The network on the easel learns to copy paintings from either place.
  paintings: [] as { src: string; title: string; note: string }[],

  // Applied AI work and vibe-coded things, e.g.
  // { title: 'Name', what: 'What it does, for whom.', href: 'https://…' }
  projects: [] as { title: string; what: string; href?: string }[],

  // The mirror-written notebook.
  notes: [
    'A model is a painter who has seen everything and been nowhere.',
    'Underpainting is a prior. Get the big shapes right and the details have somewhere to sit.',
    'Knowing when to stop: early stopping at work, restraint at the easel. I am bad at both.',
    'Vibe code the first draft. Then read it as if a stranger wrote it, because one did.',
    'Applied AI means somebody has to use it on a Tuesday.',
    'Squint. If it does not work blurry, sharper will not save it.',
  ],
}
