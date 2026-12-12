import {build} from 'esbuild'
import {cpSync,copyFileSync} from 'node:fs'
cpSync('public','dist',{recursive:true})
copyFileSync('src/index.html','dist/index.html')
copyFileSync('src/main.css','dist/main.css')
copyFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2','dist/text.woff2')
for(let s of ['italic','normal'])copyFileSync('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-'+s+'.woff2','dist/'+s+'.woff2')
for(let [path,name] of [['@fontsource/barlow-condensed','Barlow'],['@fontsource-variable/inter','Inter'],['three','Three']])copyFileSync('node_modules/'+path+'/LICENSE','dist/LICENSE-'+name+'.txt')
await build({entryPoints:['src/main.js'],outfile:'dist/game.js',bundle:true,minify:true,format:'iife',target:'es2021'})
