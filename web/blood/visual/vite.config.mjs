import {defineConfig} from 'vite';
import {resolve} from 'node:path';
export default defineConfig({build:{outDir:'visual/dist',emptyOutDir:true,lib:{entry:resolve('visual/atelier.js'),name:'EbruAtelier',formats:['iife'],fileName:()=> 'atelier.iife.js'},minify:true,sourcemap:false}})
