/** Everything personal lives here. Empty lists hide their section. */
export const me = {
  links: [{ label: 'GitHub', href: 'https://github.com/santhosh-vinci' }] as { label: string; href: string }[],

  // What I say in the studio, one line at a time.
  lines: [
    'AI/ML engineer. I build applied AI for work and vibe code for fun.',
    'I also fill pages with small sketches, and paint now and then.',
    'That network on the easel is really learning, right now. Pick something in the room to look closer.',
    'Mind the wet paint.',
  ],

  // Your ListenBrainz username. The turntable stays quiet until this is filled in.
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
