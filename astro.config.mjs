import preview from './scripts/preview.js';
import {defineConfig} from 'astro/config';
export default defineConfig({vite:{plugins:[preview]},site: 'https://mpi-informatique.github.io', base: '/devoirs', devToolbar: {enabled: false}});
