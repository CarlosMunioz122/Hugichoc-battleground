'use strict';
/* HUGICHOC BATTLEGROUNDS — servidor multijugador (Node 18+, dependencia: ws) */
const http=require('http'),fs=require('fs'),path=require('path');
const {WebSocketServer}=require('ws');
/* ===== PERSONAJES — cada uno con M1, 4 habilidades y ulti ===== */
const AR=62; // radio de la arena
const PILLARS=[[0,0,3.2],[18,18,2.2],[-18,18,2.2],[18,-18,2.2],[-18,-18,2.2],[34,0,2.6],[-34,0,2.6],[0,34,2.6],[0,-34,2.6],[28,28,1.6],[-28,28,1.6],[28,-28,1.6],[-28,-28,1.6]];
// k: tipo. d: daño. kb: empuje. up: lanzamiento. st: aturdimiento. w: retardo de carga. cd: enfriamiento
const CHARS=[
{id:'puno',n:'Puño Serio',t:'El héroe de un solo golpe',col:0xf2f2f2,c2:0xd8232a,hair:0,cape:1,hp:1.05,spd:1,m1:{d:7,rate:.36},
 s:[{n:'Puñetazo Normal',k:'cone',r:3.4,ang:80,d:18,kb:16,up:3,st:.6,w:.25,cd:6,col:0xffffff},
    {n:'Ráfaga de Puños',k:'barrage',hits:8,ev:.09,r:3.2,d:3.5,kb:2,fin:{d:8,kb:14,up:3},cd:9,col:0xffe08a},
    {n:'Salto Aplastante',k:'aoe',leap:1,r:6,d:16,kb:14,up:7,st:.5,w:.6,cd:10,col:0xffc060},
    {n:'Contragolpe',k:'counter',t:1,d:22,kb:18,st:1.2,cd:12,col:0xff6a40}],
 u:{n:'Puñetazo Serio',k:'beam',len:42,wd:5,d:60,kb:40,up:10,st:1.5,w:1.0,inv:1.1,col:0xfff2c0}},
{id:'cyborg',n:'Cyborg Ígneo',t:'Máquina de combate',col:0xd8b04a,c2:0x30343c,hair:1,hp:1,spd:1.02,m1:{d:6,rate:.34},
 s:[{n:'Incinerar',k:'beam',len:22,wd:2.4,d:14,kb:7,st:.3,w:.35,cd:6,col:0xff7a20},
    {n:'Lluvia de Fuego',k:'proj',n2:5,spread:34,spd:30,d:7,r:.9,kb:5,life:1.4,boom:1.6,cd:8,col:0xff6a10},
    {n:'Ráfaga Metálica',k:'barrage',hits:6,ev:.1,r:3.2,d:4,kb:2,fin:{d:6,kb:12},cd:8,col:0xffd060},
    {n:'Propulsor',k:'lunge',dist:13,spd:42,d:10,kb:10,st:.4,hr:2.2,cd:7,col:0xff9a40}],
 u:{n:'Cañón Definitivo',k:'beam',len:55,wd:7,d:55,kb:35,up:8,st:1.5,w:1.2,inv:1.3,col:0xff5a10}},
{id:'ninja',n:'Sombra Ninja',t:'Rápido y letal',col:0x23262e,c2:0x8a2be2,hair:2,hp:.9,spd:1.12,m1:{d:5,rate:.27},
 s:[{n:'Shuriken',k:'proj',n2:3,spread:16,spd:42,d:6,r:.7,kb:3,life:1,cd:5,col:0xc0c8ff},
    {n:'Paso Sombrío',k:'tp',mode:'behind',range:26,d:12,kb:6,st:.6,cd:8,col:0x8a2be2},
    {n:'Cortina de Humo',k:'buff',t:4,spd:1.3,inv:1,cd:14,col:0x9a9aa8},
    {n:'Danza de Cuchillas',k:'barrage',hits:10,ev:.07,r:3.2,d:3,kb:2,fin:{d:6,kb:12},cd:10,col:0xd0d8ff}],
 u:{n:'Mil Cortes',k:'grab',r:14,hits:16,ev:.08,d:3.2,fd:20,kb:26,up:6,w:.1,col:0xff3a6a}},
{id:'hielo',n:'Maga Glacial',t:'Reina de la escarcha',col:0x9fd8ff,c2:0xe8f6ff,hair:3,hp:.92,spd:1,m1:{d:5,rate:.4},
 s:[{n:'Estaca de Hielo',k:'proj',n2:1,spd:46,d:14,r:1.1,kb:8,st:.9,life:1.1,pierce:1,cd:5,col:0xa0e8ff},
    {n:'Nova Helada',k:'aoe',r:7.5,d:12,kb:7,st:1.3,w:.3,cd:10,col:0x9fe0ff},
    {n:'Orbe Gélido',k:'proj',n2:1,spd:17,d:16,r:1.4,kb:6,st:.5,life:3.2,homing:1,boom:2.2,cd:9,col:0xd8f4ff},
    {n:'Ventisca',k:'zone',at:14,r:7,t:5,tick:.5,d:4,slow:.5,cd:14,col:0xe0f6ff}],
 u:{n:'Era Glacial',k:'aoe',r:23,d:40,kb:18,up:5,st:2.6,w:1.4,inv:1.5,col:0xbfeaff}},
{id:'rayo',n:'Samurái Trueno',t:'Filo del relámpago',col:0x3a4a8a,c2:0xffe23a,hair:4,hp:1,spd:1.05,m1:{d:7,rate:.38},
 s:[{n:'Corte Relámpago',k:'lunge',dist:15,spd:48,d:16,kb:10,st:.5,hr:2.3,cd:6,col:0xfff060},
    {n:'Tajo en Arco',k:'cone',r:4.6,ang:150,d:18,kb:14,up:2,st:.5,w:.25,cd:7,col:0xffe84a},
    {n:'Castigo del Cielo',k:'strike',seek:26,r:4,d:28,kb:12,up:4,st:1,w:.9,cd:9,col:0xfff7a0},
    {n:'Carga Eléctrica',k:'buff',t:5,spd:1.35,dmg:1.2,cd:14,col:0xffe23a}],
 u:{n:'Tormenta Final',k:'rain',n2:10,spread:15,r:4,d:22,kb:12,up:5,st:.8,w:.7,inv:1,col:0xfff7a0}},
{id:'bers',n:'Berserker',t:'Furia desatada',col:0x8a2a1a,c2:0x2a2a2a,hair:5,hp:1.25,spd:.95,m1:{d:9,rate:.5},
 s:[{n:'Rugido',k:'buff',t:6,dmg:1.35,arm:.3,cd:15,col:0xff3a20},
    {n:'Salto Titán',k:'aoe',leap:1,r:5.2,d:18,kb:15,up:8,st:.6,w:.6,cd:9,col:0xff7a40},
    {n:'Cadena Gancho',k:'pull',r:17,ang:60,d:8,st:1,force:26,cd:9,col:0xc0c0c8},
    {n:'Terremoto',k:'aoe',r:8.5,d:20,kb:6,up:10,st:1,w:.6,cd:12,col:0xb08a5a}],
 u:{n:'Furia Titánica',k:'buff',t:10,dmg:1.6,spd:1.25,arm:.5,heal:3,aoe:{r:12,d:20,kb:18,up:6,st:1},w:.8,inv:.9,col:0xff2a10}},
{id:'viento',n:'Monje del Viento',t:'Aire y disciplina',col:0xe8d8a8,c2:0x58b878,hair:6,hp:.95,spd:1.1,m1:{d:5,rate:.3},
 s:[{n:'Ráfaga',k:'proj',n2:1,spd:38,d:10,r:1.4,kb:16,life:.9,cd:4,col:0xd0ffe0},
    {n:'Tornado',k:'zone',at:10,r:5,t:3,tick:.4,d:3,pull:12,cd:11,col:0xc8ffe0},
    {n:'Patada Alta',k:'cone',r:3.6,ang:90,d:16,kb:3,up:17,st:1,w:.2,cd:7,col:0xb0ffd0},
    {n:'Impulso Aéreo',k:'lunge',dist:17,spd:46,d:6,kb:6,up:5,hr:2,cd:6,col:0xd0ffe0}],
 u:{n:'Huracán',k:'aoe',r:15,d:38,kb:20,up:15,st:1.6,w:1.0,inv:1.1,pull:16,col:0xa0ffd0}},
{id:'dragon',n:'Dragón Ígneo',t:'Aliento de llamas',col:0xc02a1a,c2:0xffa020,hair:7,hp:1,spd:1,m1:{d:6,rate:.36},
 s:[{n:'Bola de Fuego',k:'proj',n2:1,spd:32,d:16,r:1.3,kb:9,life:1.4,boom:3,cd:5,col:0xff7a10},
    {n:'Ola de Llamas',k:'cone',r:8.5,ang:100,d:16,kb:10,st:.4,w:.3,cd:8,col:0xff5a10},
    {n:'Meteoro',k:'strike',dist:18,seek:0,r:5,d:28,kb:12,up:6,st:.7,w:1.3,cd:11,col:0xff9a30},
    {n:'Vuelo Ígneo',k:'lunge',dist:16,spd:44,d:12,kb:9,st:.4,hr:2.3,cd:7,col:0xffa040}],
 u:{n:'Meteoro Gigante',k:'strike',dist:20,seek:0,r:12,d:70,kb:26,up:12,st:1.8,w:2.0,inv:.4,col:0xff4a00}},
{id:'box',n:'Boxeador',t:'Pies ligeros, puños de acero',col:0x2a6ad8,c2:0xf2f2f2,hair:8,hp:1,spd:1.08,m1:{d:6,rate:.26},
 s:[{n:'Jab Doble',k:'barrage',hits:4,ev:.08,r:3.1,d:4,kb:2,fin:{d:6,kb:9},cd:4,col:0xffffff},
    {n:'Gancho Ascendente',k:'cone',r:3.2,ang:70,d:18,kb:3,up:15,st:1,w:.18,cd:7,col:0xffe0a0},
    {n:'Esquiva Total',k:'counter',t:.9,d:20,kb:14,st:1.3,cd:11,col:0x6ab0ff},
    {n:'Cruzado',k:'lunge',dist:10,spd:36,d:14,kb:16,st:.6,hr:2.2,cd:6,col:0xffffff}],
 u:{n:'K.O.',k:'grab',r:9,hits:8,ev:.1,d:5,fd:35,kb:32,up:6,w:.1,col:0xffd23a}},
{id:'alq',n:'Alquimista',t:'Química mortal',col:0x4a9a4a,c2:0xb04ad8,hair:9,hp:.95,spd:1,m1:{d:5,rate:.36},
 s:[{n:'Ácido',k:'proj',n2:1,spd:26,d:10,r:1.1,kb:4,st:.3,life:1.3,boom:2,cd:4,col:0x8aff4a},
    {n:'Nube Tóxica',k:'zone',at:8,r:6,t:6,tick:.5,d:3,slow:.7,cd:12,col:0x7aff5a},
    {n:'Poción Curativa',k:'heal',amt:28,t:3,heal:3,cd:16,col:0xff6ab0},
    {n:'Frasco Explosivo',k:'strike',dist:14,seek:0,r:4,d:20,kb:10,up:5,w:.5,cd:8,col:0xff9a30}],
 u:{n:'Plaga',k:'zone',at:0,r:13,t:8,tick:.5,d:6,slow:.6,w:.5,inv:.6,col:0x9aff3a}},
{id:'roca',n:'Titán de Roca',t:'Inamovible',col:0x8a7a6a,c2:0x5a4a3a,hair:10,hp:1.35,spd:.92,m1:{d:8,rate:.5},
 s:[{n:'Roca Lanzada',k:'proj',n2:1,spd:28,d:18,r:1.5,kb:10,life:1.2,cd:6,col:0xa89a8a},
    {n:'Pisotón',k:'aoe',r:5.2,d:14,kb:8,st:.8,w:.4,cd:8,col:0xb09a7a},
    {n:'Onda Sísmica',k:'proj',n2:1,spd:24,d:14,r:2.2,kb:6,up:7,life:1.3,pierce:1,cd:8,col:0xc0a070},
    {n:'Piel de Piedra',k:'buff',t:5,arm:.6,cd:13,col:0x9a8a7a}],
 u:{n:'Cataclismo',k:'aoe',r:17,d:48,kb:22,up:11,st:1.8,w:1.3,inv:1.4,col:0xc09a60}},
{id:'espectro',n:'Espectro',t:'Maestro de la gravedad',col:0x3a2a5a,c2:0x8a5aff,hair:11,hp:.95,spd:1.04,m1:{d:5,rate:.33},
 s:[{n:'Esfera Oscura',k:'proj',n2:1,spd:21,d:14,r:1.4,kb:6,life:3,homing:1,boom:2,cd:6,col:0x9a5aff},
    {n:'Salto Dimensional',k:'tp',mode:'fwd',dist:17,d:8,kb:6,st:.3,cd:6,col:0xb08aff},
    {n:'Atracción',k:'pull',r:15,ang:360,d:6,st:.8,force:22,cd:10,col:0x7a4aff},
    {n:'Drenaje',k:'cone',r:6.2,ang:90,d:14,kb:4,w:.25,drain:1,cd:9,col:0xd05aff}],
 u:{n:'Agujero Negro',k:'zone',at:12,r:12,t:4,tick:.4,d:5,pull:16,fin:{d:30,kb:24,up:8,st:1.2},w:.6,inv:.6,col:0x5a2aff}}
];

/* ===== SIMULACIÓN COMPARTIDA (servidor y modo local) ===== */
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a),lerp=(a,b,t)=>a+(b-a)*t;
const angD=(a,b)=>{let d=a-b;while(d>Math.PI)d-=6.2832;while(d<-Math.PI)d+=6.2832;return d};
function colRes(p,rad){rad=rad||.6;for(const q of PILLARS){const dx=p.x-q[0],dz=p.z-q[1],d=Math.hypot(dx,dz),m=q[2]+rad;if(d<m&&d>1e-4){p.x=q[0]+dx/d*m;p.z=q[1]+dz/d*m}}
 const d=Math.hypot(p.x,p.z);if(d>AR-1){p.x*=(AR-1)/d;p.z*=(AR-1)/d}}
const MAXHP=100,GUARD=60;
function createRoom(code,cfg,send){
 cfg=cfg||{};
 const R={code,pub:!!cfg.pub,dead:false,t:0,players:new Map(),projs:[],zones:[],q:[],nid:1,pid:1,state:'play',left:cfg.time||360,goal:cfg.goal||20,endT:0,hist:[],tk:0,botWant:cfg.bots==null?4:cfg.bots,maxP:cfg.max||14,idle:0,specs:new Set()};
 const bc=m=>{for(const p of R.players.values())if(!p.bot)send(p.id,m);for(const id of R.specs)send(id,m)};
 const to=(p,m)=>{if(p&&!p.bot)send(p.id,m)};
 const later=(d,f)=>R.q.push({t:R.t+d,f});
 const foes=(p)=>{const a=[];for(const e of R.players.values())if(e!==p&&e.alive)a.push(e);return a};
 const fwd=(y)=>[Math.sin(y),Math.cos(y)];
 const spawnPos=()=>{let best=null,bd=-1;for(let i=0;i<10;i++){const a=rnd(0,6.28),r=rnd(14,50),x=Math.sin(a)*r,z=Math.cos(a)*r;let m=1e9;for(const e of R.players.values())if(e.alive)m=Math.min(m,Math.hypot(e.x-x,e.z-z));const o={x,z};colRes(o,1.5);if(m>bd){bd=m;best=o}}return best};
 function mkP(id,o){const ch=clamp(o.c|0,0,CHARS.length-1);const p={id,name:o.name||'Jugador',bot:!!o.bot,c:ch,x:0,y:0,z:0,yaw:0,vy:0,kx:0,kz:0,hp:MAXHP,mhp:MAXHP,ult:0,gd:GUARD,blk:false,blkT:0,alive:false,rs:0,stun:0,act:0,gen:0,cmb:0,cmbT:0,m1T:0,dcd:0,iframe:0,cds:[0,0,0,0],buf:null,ctr:null,lunge:null,slow:0,slowT:0,inv:0,k:0,d:0,sc:0,an:'',anT:0,ai:{t:0,mv:0,sd:1,bT:0},lastHit:0,lastBy:0};setChar(p,ch);return p}
 function setChar(p,c){p.c=c;const C=CHARS[c];p.mhp=Math.round(MAXHP*C.hp);p.hp=Math.min(p.hp,p.mhp);p.cds=[0,0,0,0]}
 function spawn(p){const s=spawnPos();p.x=s.x;p.z=s.z;p.y=0;p.yaw=Math.atan2(-s.x,-s.z);p.alive=true;p.hp=p.mhp;p.gd=GUARD;p.stun=0;p.act=0;p.iframe=1.5;p.buf=null;p.ctr=null;p.lunge=null;p.blk=false;p.kx=p.kz=0;p.vy=0;p.slow=0;p.inv=0;p.cmb=0;p.gen++;p.ult=Math.min(p.ult,40);
  to(p,{t:'spawn',x:p.x,z:p.z,yaw:p.yaw,c:p.c,hp:p.hp});bc({t:'ev',e:'spawn',id:p.id})}
 function listNames(){return[...R.players.values()].map(p=>({id:p.id,n:p.name,c:p.c,bot:p.bot?1:0}))}
 function pushNames(){bc({t:'names',list:listNames()})}
 /* ---------- daño ---------- */
 function dmgTo(src,tgt,s,o){o=o||{};if(!tgt.alive)return false;
  if(tgt.iframe>0){if(!o.noev){bc({t:'ev',e:'dodge',id:tgt.id});if(!tgt.bot&&tgt.dodgeOk!==R.t)tgt.dodgeOk=R.t,tgt.ult=Math.min(100,tgt.ult+3)}return false}
  const dir=o.dir||(()=>{const dx=tgt.x-src.x,dz=tgt.z-src.z,d=Math.hypot(dx,dz)||1;return[dx/d,dz/d]})();
  let dmg=(s.d||0)*(src.buf&&src.buf.dmg||1);let kb=s.kb||0,up=s.up||0,st=s.st||0;const flinch=!s.nf;
  // contragolpe
  if(tgt.ctr&&tgt.ctr.t>R.t){const c=tgt.ctr;tgt.ctr=null;bc({t:'ev',e:'ctr',id:tgt.id,x:tgt.x,z:tgt.z,col:c.col});tgt.iframe=Math.max(tgt.iframe,.4);
   if(src.alive&&src!==tgt)dmgTo(tgt,src,{d:c.d,kb:c.kb,st:c.st,up:4,nf:0},{noev:1});tgt.ult=Math.min(100,tgt.ult+10);return false}
  // bloqueo
  if(tgt.blk){const f=fwd(tgt.yaw),dd=f[0]*-dir[0]+f[1]*-dir[1];
   if(dd>.2&&!o.unb){if(R.t-tgt.blkT<.22){bc({t:'ev',e:'parry',id:tgt.id,x:tgt.x,z:tgt.z});if(src!==tgt){src.stun=Math.max(src.stun,.9);src.act=0;src.gen++;src.lunge=null;to(src,{t:'ev',e:'stun',s:.9})}tgt.ult=Math.min(100,tgt.ult+6);return false}
    tgt.gd-=dmg*1.1+3;dmg*=.12;kb*=.25;up=0;st=0;bc({t:'ev',e:'block',id:tgt.id,x:tgt.x,z:tgt.z});
    if(tgt.gd<=0){tgt.blk=false;tgt.gd=GUARD;tgt.stun=Math.max(tgt.stun,1.8);tgt.act=0;bc({t:'ev',e:'gbreak',id:tgt.id,x:tgt.x,z:tgt.z});to(tgt,{t:'ev',e:'stun',s:1.8})}}}
  if(tgt.buf&&tgt.buf.arm)dmg*=1-tgt.buf.arm;
  tgt.hp-=dmg;tgt.lastBy=src.id;tgt.lastHit=R.t;
  src.ult=Math.min(100,src.ult+dmg*.45);tgt.ult=Math.min(100,tgt.ult+dmg*.25);
  const armored=tgt.buf&&tgt.buf.arm>=.5;
  if(!armored&&flinch&&dmg>0&&!tgt.blk){tgt.stun=Math.max(tgt.stun,Math.max(st,.22));if(tgt.act>0||tgt.lunge||tgt.chan){tgt.act=0;tgt.gen++;tgt.lunge=null;tgt.chan=null}}
  else if(st>0&&!armored)tgt.stun=Math.max(tgt.stun,st);
  if(kb>0||up>0){const kv=kb*(armored?.3:1);knock(tgt,dir[0]*kv,up*(armored?.3:1),dir[1]*kv,tgt.stun)}
  bc({t:'ev',e:'hit',id:tgt.id,x:tgt.x,z:tgt.z,d:Math.round(dmg),by:src.id,k:kb>14||up>8?2:1,col:s.col||0xffffff});
  if(tgt.hp<=0)kill(tgt,src);return true}
 function knock(p,vx,vy,vz,stun){if(p.bot){p.kx=vx;p.kz=vz;if(vy>0)p.vy=vy}else send(p.id,{t:'kb',vx:+vx.toFixed(2),vy:+vy.toFixed(2),vz:+vz.toFixed(2),s:+(stun||0).toFixed(2)})}
 function kill(v,k){v.alive=false;v.hp=0;v.rs=R.t+3.4;v.d++;v.chan=null;v.lunge=null;v.act=0;v.gen++;v.blk=false;v.zoneDie=1;
  if(k&&k!==v){k.k++;k.sc++;k.ult=Math.min(100,k.ult+15);k.hp=Math.min(k.mhp,k.hp+10)}
  bc({t:'ev',e:'kill',id:v.id,by:k?k.id:0,x:v.x,z:v.z,kn:k?k.name:'',vn:v.name});
  if(R.state==='play'&&k&&k.sc>=R.goal)endRound()}
 function endRound(){R.state='end';R.endT=R.t+10;const b=[...R.players.values()].sort((a,c)=>c.sc-a.sc||a.d-c.d).map(p=>({id:p.id,n:p.name,k:p.k,d:p.d,sc:p.sc,c:p.c}));bc({t:'end',b,win:b[0]&&b[0].id});
  for(const p of R.players.values()){p.blk=false;if(!p.alive)p.rs=R.endT}}
 function newRound(){R.state='play';R.left=cfg.time||360;for(const p of R.players.values()){p.k=p.d=p.sc=0;p.ult=0;spawn(p)}for(const z of R.zones)z.t=0;R.projs.length=0;bc({t:'round'});pushNames()}
 /* ---------- áreas ---------- */
 function arc(p,s,ox,oz,yaw,o){let n=0;const f=fwd(yaw),r=s.r,half=(s.ang||120)/2*Math.PI/180;
  for(const e of foes(p)){const dx=e.x-ox,dz=e.z-oz,d=Math.hypot(dx,dz);if(d>r+.5)continue;if(s.ang<360&&d>.9){const a=Math.abs(angD(Math.atan2(dx,dz),yaw));if(a>half)continue}
   if(dmgTo(p,e,s,{dir:d>.01?[dx/d,dz/d]:f}))n++;if(n&&s.drain)p.hp=Math.min(p.mhp,p.hp+s.d*.9)}
  return n}
 function circ(p,s,x,z,r){let n=0;for(const e of foes(p)){const dx=e.x-x,dz=e.z-z,d=Math.hypot(dx,dz);if(d>r+.5)continue;if(dmgTo(p,e,s,{dir:d>.01?[dx/d,dz/d]:[0,1]}))n++}return n}
 function line(p,s,ox,oz,yaw,len,wd){let n=0;const f=fwd(yaw);for(const e of foes(p)){const dx=e.x-ox,dz=e.z-oz,al=dx*f[0]+dz*f[1];if(al<-.5||al>len)continue;const pe=Math.abs(dx*f[1]-dz*f[0]);if(pe>wd/2+.55)continue;if(dmgTo(p,e,s,{dir:f}))n++}return n}
 const fx=(o)=>bc(Object.assign({t:'ev',e:'fx'},o));
 /* ---------- habilidades ---------- */
 function cast(p,s,m,isUlt){
  const gen=p.gen;const ok=()=>p.alive&&p.gen===gen;const f=fwd(p.yaw);
  const wnd=s.w||0;p.act=Math.max(p.act,wnd+(s.rec==null?.25:s.rec));if(s.inv)p.iframe=Math.max(p.iframe,s.inv);
  if(isUlt)p.act=Math.max(p.act,wnd+.5);
  const an=isUlt?'u':'s'+(p.cur||0);bc({t:'ev',e:'an',id:p.id,a:an,w:wnd});
  switch(s.k){
  case'cone':fx({k:'cone',id:p.id,r:s.r,ang:s.ang,col:s.col,w:wnd});later(wnd,()=>{if(ok())arc(p,s,p.x,p.z,p.yaw)});break;
  case'aoe':if(s.leap){to(p,{t:'ev',e:'imp',vx:f[0]*7,vz:f[1]*7,vy:12})}
   fx({k:'mark',x:p.x+(s.leap?f[0]*(wnd*7):0),z:p.z+(s.leap?f[1]*(wnd*7):0),r:s.r,col:s.col,w:wnd,id:s.leap?0:p.id});
   later(wnd,()=>{if(!ok())return;if(s.pull)pullAll(p,s.r,s.pull,360);fx({k:'ring',x:p.x,z:p.z,r:s.r,col:s.col,up:s.up||0});circ(p,s,p.x,p.z,s.r)});break;
  case'beam':fx({k:'beamw',id:p.id,len:s.len,wd:s.wd,col:s.col,w:wnd});later(wnd,()=>{if(!ok())return;fx({k:'beam',x:p.x,z:p.z,yaw:p.yaw,len:s.len,wd:s.wd,col:s.col,big:isUlt?1:0});line(p,s,p.x,p.z,p.yaw,s.len,s.wd)});break;
  case'proj':{const n=s.n2||1;later(wnd,()=>{if(!ok())return;for(let i=0;i<n;i++){const a=p.yaw+(n>1?((i/(n-1))-.5)*(s.spread||20)*Math.PI/180:0),d=fwd(a);R.projs.push({id:R.pid++,o:p.id,x:p.x+d[0]*1.2,y:1.2,z:p.z+d[1]*1.2,dx:d[0],dz:d[1],spd:s.spd,life:s.life||1.5,s,hit:new Set(),col:s.col})}})}break;
  case'lunge':{const t=s.dist/s.spd;p.lunge={t,dx:f[0],dz:f[1],s,hit:new Set()};p.act=t+.2;to(p,{t:'ev',e:'lunge',dx:f[0],dz:f[1],spd:s.spd,tm:t});fx({k:'trail',id:p.id,col:s.col,t});}break;
  case'barrage':{p.chan={n:s.hits,ev:s.ev,t:wnd,s,gen};p.act=wnd+s.hits*s.ev+.25;break}
  case'tp':{let nx=p.x+f[0]*(s.dist||10),nz=p.z+f[1]*(s.dist||10),yaw=p.yaw;
   if(s.mode==='behind'){let b=null,bd=s.range;for(const e of foes(p)){const d=Math.hypot(e.x-p.x,e.z-p.z);if(d<bd&&!(e.inv>0&&e.bot===false&&0)){bd=d;b=e}}
    if(b){const bf=fwd(b.yaw);nx=b.x-bf[0]*1.5;nz=b.z-bf[1]*1.5;yaw=Math.atan2(b.x-nx,b.z-nz)}}
   fx({k:'puff',x:p.x,z:p.z,col:s.col});const o={x:nx,z:nz};colRes(o);p.x=o.x;p.z=o.z;p.yaw=yaw;to(p,{t:'ev',e:'tp',x:p.x,z:p.z,yaw});fx({k:'puff',x:p.x,z:p.z,col:s.col});p.iframe=Math.max(p.iframe,.25);
   if(s.d)later(.12,()=>{if(ok())arc(p,s,p.x,p.z,p.yaw)});break}
  case'buff':p.buf={t:R.t+s.t,dmg:s.dmg||1,spd:s.spd||1,arm:s.arm||0,heal:s.heal||0,col:s.col};if(s.inv){p.inv=R.t+s.t}fx({k:'aura',id:p.id,col:s.col,t:s.t});
   if(s.aoe)later(wnd,()=>{if(!ok())return;fx({k:'ring',x:p.x,z:p.z,r:s.aoe.r,col:s.col,up:s.aoe.up});circ(p,Object.assign({col:s.col},s.aoe),p.x,p.z,s.aoe.r)});break;
  case'heal':p.hp=Math.min(p.mhp,p.hp+s.amt);if(s.t)p.buf=Object.assign(p.buf||{dmg:1,spd:1,arm:0},{t:R.t+s.t,heal:s.heal||0,col:s.col});fx({k:'aura',id:p.id,col:s.col,t:1.2});break;
  case'pull':fx({k:'cone',id:p.id,r:s.r,ang:Math.min(s.ang,180),col:s.col,w:0});later(wnd,()=>{if(!ok())return;pullAll(p,s.r,s.force,s.ang,s)});break;
  case'counter':p.ctr={t:R.t+s.t,d:s.d,kb:s.kb,st:s.st,col:s.col};p.act=s.t+.15;fx({k:'aura',id:p.id,col:s.col,t:s.t});break;
  case'strike':case'rain':{const pts=[];
   if(s.k==='rain'){for(let i=0;i<s.n2;i++){const a=rnd(0,6.28),r=Math.sqrt(Math.random())*s.spread;pts.push([p.x+Math.sin(a)*r,p.z+Math.cos(a)*r,i*.09])}}
   else{let tx=p.x+f[0]*(s.dist||12),tz=p.z+f[1]*(s.dist||12);if(s.seek){let b=null,bd=s.seek;for(const e of foes(p)){const d=Math.hypot(e.x-p.x,e.z-p.z);if(d<bd){bd=d;b=e}}if(b){tx=b.x;tz=b.z}else{tx=p.x+f[0]*10;tz=p.z+f[1]*10}}pts.push([tx,tz,0])}
   for(const[x,z,dl]of pts){fx({k:'mark',x,z,r:s.r,col:s.col,w:wnd+dl,id:0});later(wnd+dl,()=>{if(!p.alive&&!ok())return;fx({k:'sky',x,z,r:s.r,col:s.col,big:s.r>8?1:0});circ(p,s,x,z,s.r)})}break}
  case'zone':{const zx=s.at?p.x+f[0]*s.at:p.x,zz=s.at?p.z+f[1]*s.at:p.z;const o={x:zx,z:zz};later(wnd,()=>{R.zones.push({id:R.nid++,o:p.id,x:o.x,z:o.z,r:s.r,t:R.t+s.t,tick:s.tick||.5,nt:0,s,col:s.col});fx({k:'ring',x:o.x,z:o.z,r:s.r,col:s.col,up:0})});break}
  case'grab':{let b=null,bd=s.r;for(const e of foes(p)){const d=Math.hypot(e.x-p.x,e.z-p.z);if(d<bd&&e.iframe<=0){bd=d;b=e}}
   if(!b){p.cds[p.cur]=R.t+1.5;p.act=.4;break}
   const tf=fwd(b.yaw);p.x=b.x-Math.sin(Math.atan2(b.x-p.x,b.z-p.z))*1.6;p.z=b.z-Math.cos(Math.atan2(b.x-p.x,b.z-p.z))*1.6;p.yaw=Math.atan2(b.x-p.x,b.z-p.z);to(p,{t:'ev',e:'tp',x:p.x,z:p.z,yaw:p.yaw});
   const tot=s.hits*s.ev+.5;b.stun=tot+.3;b.act=0;b.gen++;b.lunge=null;b.chan=null;p.iframe=tot+.2;p.act=tot+.2;to(b,{t:'ev',e:'stun',s:tot});fx({k:'puff',x:b.x,z:b.z,col:s.col});
   for(let i=0;i<s.hits;i++)later(.15+i*s.ev,()=>{if(!p.alive||!b.alive)return;b.iframe=0;dmgTo(p,b,{d:s.d,kb:0,nf:1,col:s.col},{noev:1,unb:1});fx({k:'hit2',x:b.x,z:b.z,col:s.col})});
   later(.15+s.hits*s.ev,()=>{if(!b.alive)return;b.iframe=0;b.stun=.3;const d=fwd(p.yaw);dmgTo(p,b,{d:s.fd,kb:s.kb,up:s.up,st:1,col:s.col},{dir:d,unb:1});fx({k:'ring',x:b.x,z:b.z,r:5,col:s.col,up:0})});break}
  }}
 function pullAll(p,r,force,ang,s){const f=fwd(p.yaw),half=ang/2*Math.PI/180;let best=null;
  for(const e of foes(p)){const dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz);if(d>r)continue;if(ang<360){const a=Math.abs(angD(Math.atan2(dx,dz),p.yaw));if(a>half)continue}
   const sp=Math.min(force,d*2.2);knock(e,-dx/(d||1)*sp,3,-dz/(d||1)*sp,.5);if(s&&s.d){dmgTo(p,e,{d:s.d,st:s.st,nf:1,col:s.col},{noev:1,unb:1})}else e.stun=Math.max(e.stun,.4)}}
 /* ---------- acciones ---------- */
 function act(p,m){if(!p.alive)return;const k=m.k;if(typeof m.yaw==='number'&&isFinite(m.yaw))p.yaw=m.yaw;
  if(k==='bd'){if(p.stun<=0&&p.act<=0&&!p.blk&&p.gd>8){p.blk=true;p.blkT=R.t}return}
  if(k==='bu'){p.blk=false;return}
  if(p.stun>0)return;const C=CHARS[p.c];
  if(k==='dash'){if(R.t<p.dcd)return;p.dcd=R.t+1.9;p.iframe=Math.max(p.iframe,.3);p.act=0;p.gen++;p.blk=false;p.chan=null;p.lunge=null;const dx=+m.dx||0,dz=+m.dz||0,l=Math.hypot(dx,dz);
   const d=l>.1?[dx/l,dz/l]:fwd(p.yaw);if(p.bot){p.kx=d[0]*26;p.kz=d[1]*26}else to(p,{t:'ev',e:'dash',dx:d[0],dz:d[1]});bc({t:'ev',e:'an',id:p.id,a:'dash'});fx({k:'puff',x:p.x,z:p.z,col:0xffffff});return}
  if(p.act>0)return;p.blk=false;
  if(k==='m1'){if(R.t<p.m1T)return;const sp=p.buf&&p.buf.spd>1.2?.8:1;p.m1T=R.t+C.m1.rate*sp;p.act=C.m1.rate*.8*sp;
   if(R.t>p.cmbT)p.cmb=0;const i=p.cmb;p.cmb=(p.cmb+1)%4;p.cmbT=R.t+.9;const fin=i===3;const gen=p.gen;
   bc({t:'ev',e:'an',id:p.id,a:'m'+i});
   const s={d:C.m1.d*(fin?1.5:1),kb:fin?16:2,up:fin?5:0,st:fin?.5:0,col:CHARS[p.c].col};
   later(.1,()=>{if(!p.alive||p.gen!==gen)return;if(arc(p,s,p.x,p.z,p.yaw)>0)fx({k:'m1',x:p.x+Math.sin(p.yaw)*1.6,z:p.z+Math.cos(p.yaw)*1.6,f:fin?1:0})});
   return}
  let sk=null,isU=false;
  if(k==='u'){if(p.ult<100)return;sk=C.u;isU=true}
  else if(/^s[0-3]$/.test(k)){const i=+k[1];if(R.t<p.cds[i])return;sk=C.s[i];p.cur=i;p.cds[i]=R.t+sk.cd}
  if(!sk)return;
  if(isU){p.ult=0;p.cur=4;bc({t:'ev',e:'ult',id:p.id,n:sk.n,col:sk.col,c:p.c})}
  cast(p,sk,m,isU)}
 /* ---------- bots ---------- */
 function botAI(b,dt){if(!b.alive||b.stun>0)return;const C=CHARS[b.c];let tg=null,bd=70;
  for(const e of foes(b)){if(e.inv>R.t&&Math.random()<.9)continue;const d=Math.hypot(e.x-b.x,e.z-b.z);if(d<bd){bd=d;tg=e}}
  if(!tg){b.blk=false;return}const dx=tg.x-b.x,dz=tg.z-b.z,ang=Math.atan2(dx,dz);const ai=b.ai;
  b.yaw+=clamp(angD(ang,b.yaw),-6*dt,6*dt);
  if(R.t>ai.t){ai.t=R.t+rnd(.25,.7);ai.mv=Math.random()<.3?0:Math.random()<.5?-1:1;ai.sd=Math.random()<.5?1:-1}
  const sp=(5.2+C.spd*1.3)*(b.buf?b.buf.spd:1)*(b.slow>R.t?.5:1);let mx=0,mz=0;const f=fwd(b.yaw);
  if(b.act<=0||b.lunge==null){if(bd>2.4){mx+=f[0];mz+=f[1]}else if(bd<1.3){mx-=f[0]*.5;mz-=f[1]*.5}mx+=f[1]*ai.sd*ai.mv*.6;mz-=f[0]*ai.sd*ai.mv*.6}
  if(b.blk){mx*=.3;mz*=.3}if(b.act>0){mx*=.2;mz*=.2}
  const l=Math.hypot(mx,mz)||1;b.x+=mx/l*sp*dt*(l>.01?1:0);b.z+=mz/l*sp*dt*(l>.01?1:0);
  if(b.blk&&R.t>ai.bT)b.blk=false;
  if(b.act<=0&&!b.blk){const r=Math.random();
   if(tg.act>0&&bd<4.5&&r<.04&&b.gd>15){b.blk=true;b.blkT=R.t;ai.bT=R.t+rnd(.4,.9);return}
   if(b.ult>=100&&bd<16&&r<.2){act(b,{k:'u',yaw:b.yaw});return}
   if(R.t>b.dcd&&((bd>12&&r<.03)||(tg.act>0&&bd<5&&r<.05))){act(b,{k:'dash',dx:bd>12?f[0]:-f[0]+f[1]*ai.sd,dz:bd>12?f[1]:-f[1]-f[0]*ai.sd,yaw:b.yaw});return}
   if(r<.05){const i=Math.floor(Math.random()*4),s=C.s[i];if(R.t>=b.cds[i]){const rg=s.k==='beam'?s.len*.7:s.k==='proj'||s.k==='strike'||s.k==='tp'||s.k==='zone'?20:s.k==='lunge'?s.dist:s.k==='buff'||s.k==='heal'||s.k==='counter'?5:(s.r||5)*.9;
     const need=s.k==='heal'?b.hp<b.mhp*.6:true;if(need&&(bd<rg||(s.k==='buff'&&bd<12))&&!(s.k==='tp'&&s.mode==='behind'&&bd<4)){act(b,{k:'s'+i,yaw:b.yaw});return}}}
   if(bd<2.9&&r<.5){act(b,{k:'m1',yaw:b.yaw})}}}
 /* ---------- tick ---------- */
 R.tick=function(dt){R.t+=dt;
  // cola
  for(let i=R.q.length-1;i>=0;i--){const q=R.q[i];if(q.t<=R.t){R.q.splice(i,1);try{q.f()}catch(e){R.errs=(R.errs||0)+1;R.lastErr=e}}}
  let humans=0;
  for(const p of R.players.values()){if(!p.bot)humans++;
   if(!p.alive){if(R.state==='play'&&R.t>=p.rs&&(p.bot||p.wantSpawn!==false))spawn(p);continue}
   p.stun=Math.max(0,p.stun-dt);p.act=Math.max(0,p.act-dt);p.iframe=Math.max(0,p.iframe-dt);
   if(p.buf&&p.buf.t<R.t)p.buf=null;if(p.buf&&p.buf.heal)p.hp=Math.min(p.mhp,p.hp+p.buf.heal*dt);
   if(p.inv&&p.inv<R.t)p.inv=0;
   if(p.cmb&&R.t>p.cmbT)p.cmb=0;
   if(p.blk&&p.stun>0)p.blk=false;
   p.gd=Math.min(GUARD,p.gd+(p.blk?0:12)*dt);p.hp=Math.min(p.mhp,p.hp+.35*dt);
   if(p.lunge){const L=p.lunge;L.t-=dt;if(p.bot){p.x+=L.dx*L.s.spd*dt;p.z+=L.dz*L.s.spd*dt;}
    for(const e of foes(p)){if(L.hit.has(e.id))continue;if(Math.hypot(e.x-p.x,e.z-p.z)<L.s.hr){L.hit.add(e.id);dmgTo(p,e,L.s,{dir:[L.dx,L.dz]})}}if(L.t<=0)p.lunge=null}
   if(p.chan){const c=p.chan;if(c.gen!==p.gen){p.chan=null}else{c.t-=dt;while(c.t<=0&&c.n>0){c.n--;c.t+=c.ev;const last=c.n===0,s=c.s;const ss=last&&s.fin?Object.assign({r:s.r,ang:120,col:s.col},s.fin):{r:s.r,ang:120,d:s.d,kb:s.kb,nf:0,col:s.col};
     bc({t:'ev',e:'an',id:p.id,a:'bar',l:last?1:0});if(arc(p,ss,p.x,p.z,p.yaw)>0)fx({k:'hit2',x:p.x+Math.sin(p.yaw)*1.8,z:p.z+Math.cos(p.yaw)*1.8,col:s.col});
     if(!p.bot&&s.hits>3&&!last)to(p,{t:'ev',e:'step',dx:Math.sin(p.yaw),dz:Math.cos(p.yaw),s:5})}
     if(c.n<=0)p.chan=null}}
   if(p.bot){botAI(p,dt);
    if(p.kx||p.kz){p.x+=p.kx*dt;p.z+=p.kz*dt;const fr=Math.exp(-3.2*dt);p.kx*=fr;p.kz*=fr;if(Math.abs(p.kx)<.2&&Math.abs(p.kz)<.2)p.kx=p.kz=0}
    if(p.vy!==0||p.y>0){p.vy-=25*dt;p.y+=p.vy*dt;if(p.y<=0){p.y=0;p.vy=0}}colRes(p)}}
  // proyectiles
  for(let i=R.projs.length-1;i>=0;i--){const j=R.projs[i],o=R.players.get(j.o);j.life-=dt;let dead=j.life<=0||!o;
   if(j.s.homing&&o){let b=null,bd=24;for(const e of foes(o)){const d=Math.hypot(e.x-j.x,e.z-j.z);if(d<bd){bd=d;b=e}}if(b){const a=Math.atan2(j.dx,j.dz),t=Math.atan2(b.x-j.x,b.z-j.z),na=a+clamp(angD(t,a),-2.6*dt,2.6*dt);j.dx=Math.sin(na);j.dz=Math.cos(na)}}
   j.x+=j.dx*j.spd*dt;j.z+=j.dz*j.spd*dt;
   if(!dead){if(Math.hypot(j.x,j.z)>AR)dead=true;for(const q of PILLARS)if(Math.hypot(j.x-q[0],j.z-q[1])<q[2]+j.s.r*.5)dead=true}
   if(!dead&&o)for(const e of foes(o)){if(j.hit.has(e.id))continue;if(Math.hypot(e.x-j.x,e.z-j.z)<j.s.r+.6){j.hit.add(e.id);dmgTo(o,e,j.s,{dir:[j.dx,j.dz]});if(!j.s.pierce){dead=true;break}}}
   if(dead){if(j.s.boom&&o){fx({k:'sky',x:j.x,z:j.z,r:j.s.boom,col:j.col,big:0});for(const e of foes(o)){if(j.hit.has(e.id))continue;const dd=Math.hypot(e.x-j.x,e.z-j.z);if(dd<j.s.boom+.5)dmgTo(o,e,{d:j.s.d*.6,kb:j.s.kb*.7,st:j.s.st,col:j.col},{dir:[(e.x-j.x)/(dd||1),(e.z-j.z)/(dd||1)]})}}R.projs.splice(i,1)}}
  // zonas
  for(let i=R.zones.length-1;i>=0;i--){const z=R.zones[i],o=R.players.get(z.o);if(z.t<=R.t||!o){if(z.s.fin&&o&&R.t>=z.t-1){fx({k:'sky',x:z.x,z:z.z,r:z.r,col:z.col,big:1});circ(o,Object.assign({col:z.col},z.s.fin),z.x,z.z,z.r)}R.zones.splice(i,1);continue}
   for(const e of foes(o||{id:-1})){const dx=z.x-e.x,dz=z.z-e.z,d=Math.hypot(dx,dz);if(d>z.r)continue;
    if(z.s.slow){e.slow=R.t+.3}
    if(z.s.pull&&d>1){const sp=Math.min(z.s.pull,d*3)*dt*3;if(e.bot){e.x+=dx/d*sp*.5;e.z+=dz/d*sp*.5}else{to(e,{t:'ev',e:'pull',dx:dx/d,dz:dz/d,s:z.s.pull})}}}
   z.nt-=dt;if(z.nt<=0){z.nt=z.tick;if(o)for(const e of foes(o)){if(Math.hypot(e.x-z.x,e.z-z.z)<z.r+.4&&z.s.d)dmgTo(o,e,{d:z.s.d,nf:1,col:z.col},{noev:1,unb:1})}}}
  // bots: mantener la cantidad
  const bots=[...R.players.values()].filter(p=>p.bot);const hum=humans+R.specs.size;const want=hum?Math.max(0,Math.min(R.botWant,R.maxP-hum)):0;
  if(bots.length<want){const id=-(R.nid++);const b=mkP(id,{name:BOTN[Math.floor(Math.random()*BOTN.length)]+Math.floor(rnd(1,99)),bot:1,c:Math.floor(Math.random()*CHARS.length)});R.players.set(id,b);spawn(b);pushNames()}
  else if(bots.length>want){const b=bots[0];R.players.delete(b.id);pushNames()}
  // reloj de partida
  if(R.state==='play'){R.left-=dt;if(R.left<=0)endRound()}else if(R.t>=R.endT)newRound();
  if(!hum){R.idle+=dt;if(R.idle>30)R.dead=true}else R.idle=0;
  // snapshot
  R.tk++;if(R.tk%2===0){const ps=[],me=[];for(const p of R.players.values()){const fl=(p.blk?1:0)|(p.stun>0?2:0)|(p.iframe>0?4:0)|(p.buf?8:0)|(p.alive?16:0)|(p.inv>R.t?32:0)|(p.act>0?64:0)|(p.ctr&&p.ctr.t>R.t?128:0);
    ps.push([p.id,+p.x.toFixed(2),+p.y.toFixed(2),+p.z.toFixed(2),+p.yaw.toFixed(2),Math.round(p.hp),fl,Math.round(p.ult),p.c,p.sc,p.mhp])}
   const pj=R.projs.map(j=>[j.id,+j.x.toFixed(1),+j.z.toFixed(1),j.col,j.s.r]);const zn=R.zones.map(z=>[z.id,+z.x.toFixed(1),+z.z.toFixed(1),z.r,z.col]);
   const snap={t:'snap',ps,pj,zn,left:Math.ceil(R.left),st:R.state};bc(snap);
   if(R.tk%4===0)for(const p of R.players.values())if(!p.bot)send(p.id,{t:'me',hp:Math.round(p.hp),ult:Math.round(p.ult),gd:Math.round(p.gd),cds:p.cds.map(c=>Math.max(0,+(c-R.t).toFixed(1))),dcd:Math.max(0,+(p.dcd-R.t).toFixed(1)),sl:p.slow>R.t?1:0,bf:p.buf?+(p.buf.t-R.t).toFixed(1):0})}}
 /* ---------- API ---------- */
 R.start=()=>{};R.full=()=>[...R.players.values()].filter(p=>!p.bot).length>=R.maxP;R.humans=()=>[...R.players.values()].filter(p=>!p.bot).length;
 R.join=(id,o)=>{const p=mkP(id,o);R.players.set(id,p);send(id,{t:'joined',code:R.code,id,state:R.state,goal:R.goal});pushNames();spawn(p);return p};
 R.leave=id=>{R.players.delete(id);R.specs.delete(id);pushNames()};
 R.joinSpec=id=>{R.players.delete(id);R.specs.add(id);send(id,{t:'joined',code:R.code,id,spec:1,state:R.state,goal:R.goal});send(id,{t:'names',list:listNames()})};
 R.names=listNames;
 R.msg=(id,m)=>{if(R.specs.has(id)){if(m.t==='play'&&!R.full()){R.specs.delete(id);R.join(id,{name:String(m.name||'Jugador').replace(/[^\w\-áéíóúñÁÉÍÓÚÑ ]/g,'').trim().slice(0,14)||'Jugador',c:m.c|0})}return}
 const p=R.players.get(id);if(!p)return;
  switch(m.t){
   case'st':if(!p.alive)break;{const x=+m.x,z=+m.z;if(isFinite(x)&&isFinite(z)){const d=Math.hypot(x-p.x,z-p.z);if(d<40){p.x=clamp(x,-AR,AR);p.z=clamp(z,-AR,AR)}p.y=clamp(+m.y||0,0,30);if(isFinite(+m.yaw))p.yaw=+m.yaw}}break;
   case'a':act(p,m);break;
   case'spec':R.joinSpec(id);pushNames();break;
   case'char':{const c=m.c|0;if(c>=0&&c<CHARS.length&&c!==p.c){setChar(p,c);if(p.alive&&R.t-p.lastHit>5){p.ult=0}pushNames()}break}
   case'chat':{const x=String(m.x||'').slice(0,120);if(x)bc({t:'ev',e:'chat',id,n:p.name,x});break}
   case'name':break}};
 return R}
const BOTN=['Rex','Kira','Taro','Nova','Zed','Luna','Ryu','Blaze','Hana','Orion','Kai','Vega','Sora','Axel','Mika'];

const PORT=process.env.PORT||3000;
const srv=http.createServer((q,s)=>{
 const u=decodeURIComponent((q.url||'/').split('?')[0]);
 if(u==='/health'){s.writeHead(200);return s.end('ok')}
 if(u==='/'||u==='/index.html'){const f=path.join(__dirname,'index.html');return fs.readFile(f,(e,d)=>{if(e){s.writeHead(404);return s.end('Falta index.html junto a server.js')}s.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'});s.end(d)})}
 s.writeHead(404);s.end('404')});
const wss=new WebSocketServer({server:srv,maxPayload:2048});
const users=new Map(),rooms=new Map();let UID=1;
const cleanName=s=>String(s||'Jugador').replace(/[^\w\-áéíóúñÁÉÍÓÚÑ ]/g,'').trim().slice(0,14)||'Jugador';
const J=(ws,m)=>{if(ws.readyState===1)ws.send(JSON.stringify(m))};
function newCode(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c;do{c='';for(let i=0;i<4;i++)c+=A[Math.floor(Math.random()*A.length)]}while(rooms.has(c));return c}
function mkRoom(code,cfg){const R=createRoom(code,cfg,(id,m)=>{const u=users.get(id);if(u)J(u.ws,m)});R.pub=!!cfg.pub;R.start();rooms.set(code,R);return R}
function leave(u){if(u.room){u.room.leave(u.id);u.room=null}}
wss.on('connection',ws=>{
 const u={ws,id:UID++,name:'Jugador',room:null,mc:0,mt:Date.now()};users.set(u.id,u);
 ws.on('message',raw=>{
  const now=Date.now();if(now-u.mt>1000){u.mt=now;u.mc=0}if(++u.mc>120)return;
  let m;try{m=JSON.parse(raw)}catch(e){return}if(!m||typeof m.t!=='string')return;
  switch(m.t){
   case'hello':u.name=cleanName(m.name);J(ws,{t:'hello',name:u.name,id:u.id,online:users.size});break;
   case'join':{if(m.name)u.name=cleanName(m.name);let R=null;
    if(m.create){if(rooms.size>=60){J(ws,{t:'err',x:'Servidor lleno, prueba más tarde'});break}R=mkRoom(newCode(),{bots:Math.max(0,Math.min(10,m.bots|0))})}
    else if(m.pub){for(const r of rooms.values())if(r.pub&&!r.full()){R=r;break}if(!R){if(rooms.size>=60){J(ws,{t:'err',x:'Servidor lleno'});break}R=mkRoom(newCode(),{pub:1,bots:3})}}
    else{R=rooms.get(String(m.code||'').toUpperCase().slice(0,4));if(!R){J(ws,{t:'err',x:'No existe ninguna sala con ese código'});break}}
    if(!m.spec&&R.full()){J(ws,{t:'err',x:'La sala está llena'});break}
    leave(u);u.room=R;if(m.spec)R.joinSpec(u.id);else R.join(u.id,{name:u.name,c:m.c|0});break}
   case'leave':leave(u);break;
   default:if(u.room)u.room.msg(u.id,m)}});
 ws.on('close',()=>{leave(u);users.delete(u.id)});ws.on('error',()=>{})});
let last=Date.now();setInterval(()=>{const n=Date.now(),dt=Math.min(.1,(n-last)/1000);last=n;for(const[c,R]of rooms){R.tick(dt);if(R.dead)rooms.delete(c)}},1000/30);
srv.listen(PORT,()=>console.log('Hugichoc Battlegrounds en puerto '+PORT));
