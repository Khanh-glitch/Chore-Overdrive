import {build} from 'esbuild'
import {resolve} from 'node:path'
export async function bundle(root, modules) {
 const contents=modules.map(([alias,file])=>`export * as ${alias} from ${JSON.stringify('./src/'+file)}`).join('\n');
 const {outputFiles}=await build({stdin:{contents,resolveDir:resolve(root),loader:'ts'},bundle:true,write:false,format:'esm',platform:'node',logLevel:'silent'});
 return import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
}
export const base=[['s','game/rogue/save'],['r','game/rogue/run'],['m','game/core/math'],['l','game/data/loadout'],['u','game/data/upgrades'],['g','game/data/relics']];
export function daily(c,date,s){const seed=c.r.hash('daily|'+date)|0,rand=new c.m.Rng(seed);const v=c.r.newRun('daily',seed,rand.pick(c.l.CHARS).id,rand.pick(c.l.WEAPONS).id,1,s);return {hero:v.char,weapon:v.weapon,map:v.map,starter:v.ups,hp:v.hp,offers:c.r.draft(v,c.r.rngFor(v,'test-shop-draft'),3),shelf:c.r.shopStock(v,c.r.rngFor(v,'test-shop'),0)}}
