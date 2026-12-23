import { readdirSync } from 'node:fs'
import { defineConfig } from 'vite'

// Relative paths, so the build works at a domain root and under /hola/ on GitHub Pages.
// scripts/posts.mjs writes blog/ just before this runs.
export default defineConfig({
  base: './',
  build: { rollupOptions: { input: ['index.html', ...readdirSync('blog').map((f) => `blog/${f}`)] } },
})
