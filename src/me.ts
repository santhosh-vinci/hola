/** Everything personal lives here. Empty lists hide their section. */
export const me = {
  links: [{ label: 'GitHub', href: 'https://github.com/santhosh-vinci' }, { label: 'LinkedIn', href: 'https://www.linkedin.com/in/santhosh-davinci' }, { label: 'Instagram', href: 'https://www.instagram.com/sandy_an_artist/' }] as { label: string; href: string }[],

  // Your ListenBrainz username. The record stays quiet until this is filled in.
  listenbrainz: 'sandy_vinci01',

  // Photos or scans of real paintings. Put files in public/art/ and list them, e.g.
  // { src: './art/blue-door.jpg', title: 'Blue door', note: 'Gouache, 2026' }
  // Pictures from Google Drive need nothing here: scripts/drive.mjs brings them in.
  // The network on the easel learns to copy paintings from either place.
  paintings: [] as { src: string; title: string; note: string }[],

  // Work. `toy` is the small demo beside it: ask, match or forms (src/work.ts). Leave it out for text only.
  stack: 'Give me whatever stack. GPT and Claude are with me.',
  projects: [
    { title: 'GraphMate', what: 'RAG for a sales team. They ask a question and get an answer from their own documents. It runs in production on an on-premises server with a local model, so the data stays in-house.', toy: 'ask', hint: 'Try a toy one. It only knows this page.' },
    { title: 'RegiGuard', what: 'Takes batches of photos from registration applications and uses facial recognition to find candidates who registered more than once.', toy: 'match', hint: 'These faces are made up, one pixel at a time.' },
    { title: 'FormCraft', what: 'A dynamic form builder. It reads the Excel SOW a client sends, turns it into JSON, and builds the form from that JSON.', toy: 'forms', hint: 'Change the sheet and the form follows.' },
  ] as { title: string; what: string; href?: string; toy?: 'ask' | 'match' | 'forms'; hint?: string }[],

  // The notes beside the Mona Lisa.
  notes: [
    'A model is a painter who has seen everything and been nowhere.',
    'Underpainting is a prior. Get the big shapes right and the details have somewhere to sit.',
    'Knowing when to stop: early stopping at work, restraint at the easel. I am bad at both.',
    'Vibe code the first draft. Then read it as if a stranger wrote it, because one did.',
    'Applied AI means somebody has to use it on a Tuesday.',
    'Squint. If it does not work blurry, sharper will not save it.',
  ],
}
