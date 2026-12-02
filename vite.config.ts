import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base ensures seamless deployment on Cloudflare Pages, Vercel, Netlify, or GitHub Pages subpaths
  base: './',
});
