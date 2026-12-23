import { defineConfig } from 'vite'

// Relative paths, so the build works at a domain root and under /hola/ on GitHub Pages.
export default defineConfig({ base: './' })
