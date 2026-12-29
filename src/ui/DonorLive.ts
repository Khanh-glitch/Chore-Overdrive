import {useEffect,useRef,useState} from 'react';
import type {Game} from '../game/game';
type Live={time:number;max:number;mood:number;hx:number;beat:number;jolt:number;rank:number;rage:number;orders:number[][]};
export function useLive(game:Game, fn:(l:Live,dt:number,t:number)=>void){
 const cb=useRef(fn);useEffect(()=>{cb.current=fn});
 useEffect(()=>{let raf=0,last=performance.now(),prev=game.hud.s.hurtId,jolt=0;
 const frame=(n:number)=>{raf=requestAnimationFrame(frame);const s=game.hud.s,dt=Math.max(0,Math.min(.05,(n-last)/1000));last=n;
 if(s.paused||s.phase!=='play')return;const f=game.fusion; const hot=game.time<14;
 if(prev!==s.hurtId){prev=s.hurtId;jolt=1}jolt=Math.max(0,jolt-dt*3);
 const mood=s.momFight?-1:hot?-.9:Math.max(-.85,Math.min(.95,s.pct/Math.max(1,s.goal)*1.5-.45));
 cb.current({time:game.time,max:s.duration,mood,hx:Math.max(0,Math.min(1,(game.hero.pos.x+7)/14)),beat:game.music.beat()?.phase??0,jolt,rank:f.style.k,rage:game.rage/f.rageNeed,orders:f.order?[[f.left/15,f.held/f.order.hold]]:[]},dt,s.reduce?0:n/1000);
 };raf=requestAnimationFrame(frame);return()=>cancelAnimationFrame(raf)},[game])
}

// ZIP2's exact viewport scale (its original game sets --ui on resize).
const bScale=()=>Math.max(1,Math.min(1.9,1+(Math.min(innerWidth/1280,innerHeight/720)-1)*.72));
export function useBZoom(){const [z,setZ]=useState(bScale);useEffect(()=>{const change=()=>setZ(bScale());window.addEventListener('resize',change);return()=>window.removeEventListener('resize',change)},[]);return z;}
