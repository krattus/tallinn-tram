import {build} from 'esbuild'
import {cpSync,copyFileSync} from 'node:fs'
cpSync('public','dist/client',{recursive:true})
copyFileSync('src/index.html','dist/client/index.html')
copyFileSync('src/main.css','dist/client/main.css')
copyFileSync('node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2','dist/client/text.woff2')
for(let s of ['italic','normal'])copyFileSync('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-'+s+'.woff2','dist/client/'+s+'.woff2')
for(let [path,name] of [['@fontsource/barlow-condensed','Barlow'],['@fontsource-variable/inter','Inter'],['three','Three']])copyFileSync('node_modules/'+path+'/LICENSE','dist/client/LICENSE-'+name+'.txt')
await build({entryPoints:['src/main.js'],outfile:'dist/client/game.js',bundle:true,minify:true,format:'iife',target:'es2021'})

import {mkdirSync} from 'node:fs'
mkdirSync('dist/server',{recursive:true})
mkdirSync('dist/.openai',{recursive:true})
copyFileSync('worker.js','dist/server/index.js')
copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
cpSync('drizzle','dist/.openai/drizzle',{recursive:true})
