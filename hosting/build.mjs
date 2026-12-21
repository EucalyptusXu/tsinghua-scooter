import {readFileSync,writeFileSync,readdirSync,mkdirSync,cpSync} from 'node:fs'
const files={}
const mime={mp3:'audio/mpeg',js:'text/javascript',html:'text/html;charset=utf-8',css:'text/css',webp:'image/webp',svg:'image/svg+xml',ttf:'font/ttf',png:'image/png',txt:'text/plain'}
for(const f of readdirSync('game',{recursive:true})){
 const type=mime[f.split('.').pop()]
 if(type)files['/'+f]=[type,readFileSync('game/'+f,'base64')]
}
const read=f=>readFileSync(f,'utf8')
const hard=read('game/difficulty.js').split('const hardSeeds=')[1].split('if(typeof module')[0]
const rules=read('game/links.js')+'\nconst tourRules={parking,routeSeeds,multiplier},tourHardSeeds='+hard+'\n'+read('hosting/tour.cjs')+'\n'+read('game/race.js').replace(/ const \{parking,routeSeeds,multiplier\}=.*\n/,'')
mkdirSync('dist/server',{recursive:true})
cpSync('.openai/hosting.json','dist/.openai/hosting.json')
cpSync('hosting/drizzle','dist/drizzle',{recursive:true})
writeFileSync('dist/server/index.js',rules+'\n'+read('hosting/ranking.cjs')+'\n'+read('hosting/worker.js')+'\nconst files='+JSON.stringify(files))
