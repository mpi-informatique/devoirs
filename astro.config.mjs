import react from '@astrojs/react';
import tailwind from '@tailwindcss/vite';
import preview from './scripts/preview.js';
import {defineConfig} from 'astro/config';
export default defineConfig({integrations:[react()],vite:{plugins:[tailwind(),preview]},site: 'https://mpi-informatique.github.io', base: '/devoirs', devToolbar: {enabled: false}});
