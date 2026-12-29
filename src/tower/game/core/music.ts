/** Tower translates scene moods into Main's authored score. Only one scheduler may run. */
import {Music as MainMusic,type Mood as MainMood} from '../../../game/core/music';
export type Mood='off'|'menu'|'stairs'|'play'|'boss'|'fever';
const maps:Record<Mood,MainMood>={off:'off',menu:'title',stairs:'map',play:'play',boss:'boss',fever:'hot'};
export class Music {
 mood:Mood='off';heat=0;private track:MainMusic;
 constructor(c:AudioContext){this.track=new MainMusic({ctx:c});}
 set(m:Mood){this.mood=m;this.track.setMood(maps[m]);}
 setLevel(v:number){this.track.setVolume(v);}
 duck(d:number){this.track.duck(d);}
 get bpm(){return {off:100,menu:88,stairs:100,play:116,boss:134,fever:144}[this.mood];}
 phase(){return this.track.beat()?.phase??.5;}
 dispose(){this.track.dispose();}
}
