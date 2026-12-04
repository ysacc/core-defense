import * as T from './vendor/three.module.js';
import {route,pads,point} from './map.js';
export function createArena(canvas,types){
const gl=canvas.getContext('webgl2',{antialias:true});
if(!gl) return createCanvasArena(canvas,types);
const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
const scene=new T.Scene();scene.background=new T.Color(0x101d2d);scene.fog=new T.Fog(0x101d2d,25,65);
const camera=new T.OrthographicCamera(-9,9,5,-5,.1,100);camera.position.set(4,22,19);camera.lookAt(0,0,0);
scene.add(new T.HemisphereLight(0xb8e4ff,0x202035,2.1));const sun=new T.DirectionalLight(0xffe1bc,3);sun.position.set(-7,14,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-13,right:13,top:11,bottom:-11,near:.1,far:40});sun.shadow.bias=-.0004;scene.add(sun);
const rim=new T.DirectionalLight(0x46aaff,2);rim.position.set(8,5,-8);scene.add(rim);
const mat=(c,metal=.65)=>new T.MeshStandardMaterial({color:c,metalness:metal,roughness:.38});const glow=c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:2.1,metalness:.25,roughness:.3});
const dark=mat(0x26394d),steel=mat(0x74899b),black=mat(0x101c29),cyan=glow(0x32dfff);
const boxGeo=new T.BoxGeometry(1,1,1),cylGeo=new T.CylinderGeometry(1,1,1,20),sphereGeo=new T.SphereGeometry(1,18,12);
function mesh(parent,g,m,x,y,z,sx,sy,sz){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
const box=(p,m,x,y,z,a,b,c)=>mesh(p,boxGeo,m,x,y,z,a,b,c);
const cyl=(p,m,x,y,z,a,b)=>mesh(p,cylGeo,m,x,y,z,a,b,a);
const sphere=(p,m,x,y,z,a,b=a,c=a)=>mesh(p,sphereGeo,m,x,y,z,a,b,c);
const X=x=>(x-480)/84,Z=l=>(l-2)*1.12;
const grass=mat(0x568745,.05), grass2=mat(0x73a555,.05), rock=mat(0x748478,.1),sand=mat(0xd5ae72,.04),edge=mat(0x92734e,.04),trunk=mat(0x765136,.05),leaf=mat(0x38734b,.05);
scene.background=new T.Color(0x9dc3cc);scene.fog=new T.Fog(0x9dc3cc,35,80);
box(scene,rock,0,-.65,0,13.7,1,8.5);box(scene,grass,0,-.1,0,13.6,.22,8.4);
const tiles=[];
for(let i=0;i<route.length-1;i++){const [x,z]=route[i],[xx,zz]=route[i+1],len=Math.hypot(xx-x,zz-z),ang=-Math.atan2(zz-z,xx-x);let border=box(scene,edge,(x+xx)/2,.025,(z+zz)/2,len+.15,.045,1.12);border.rotation.y=ang;let path=box(scene,sand,(x+xx)/2,.06,(z+zz)/2,len+.09,.045,.94);path.rotation.y=ang;cyl(scene,sand,x,.06,z,.47,.05);}
cyl(scene,sand,6,.06,-1.95,.47,.05);
pads.forEach(([x,z],i)=>{cyl(scene,rock,x,.12,z,.49,.2);const tile=cyl(scene,steel,x,.24,z,.39,.08);tile.userData.cell={lane:0,col:i};tiles.push(tile);cyl(scene,cyan,x,.28,z,.32,.035);cyl(scene,dark,x,.31,z,.27,.045);});
const reactor=new T.Group();reactor.position.set(6.15,0,-1.95);scene.add(reactor);cyl(reactor,rock,0,.2,0,.65,.4);cyl(reactor,steel,0,.55,0,.49,.45);sphere(reactor,cyan,0,1.02,0,.32,.48,.32);cyl(reactor,dark,0,1.5,0,.39,.14);
const gate=new T.Group();gate.position.set(-6.15,0,2.15);scene.add(gate);for(const z of [-.66,.66])box(gate,rock,0,.7,z,.48,1.4,.45);box(gate,steel,0,1.5,0,.5,.27,1.75);box(gate,glow(0xff426e),.26,1.5,0,.04,.1,1.35);
let seed=42;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
for(let i=0;i<95;i++){let x=(rnd()-.5)*13,z=(rnd()-.5)*8;if(pads.some(p=>Math.hypot(x-p[0],z-p[1])<.8)||route.slice(1).some((b,j)=>{let a=route[j],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<.8}))continue;if(rnd()>.48){let h=.6+rnd()*.7;cyl(scene,trunk,x,h*.32,z,.09,h*.65);sphere(scene,leaf,x,h*.75,z,.36,h*.54,.36);sphere(scene,grass2,x+.16,h*.64,z+.14,.24,.32,.24);}else{sphere(scene,rock,x,.12,z,.18+rnd()*.15,.16,.19);}}
const floor=box(scene,mat(0x6d9698,.02),0,-1.2,0,100,.1,100);floor.castShadow=false;
const colors=types.map(t=>glow(t.color)),enemyColors=[0xff496e,0xffa445,0xa77bff,0xff164e].map(glow);
const towerMap=new Map(),enemyMap=new Map();const temp=new T.Group();scene.add(temp);
function tower(t){let g=new T.Group(),a=colors[t.type];cyl(g,black,0,.18,0,.43,.22);cyl(g,steel,0,.34,0,.35,.18);cyl(g,a,0,.44,0,.32,.045);cyl(g,dark,0,.61,0,.23,.33);
if(t.type===5){cyl(g,steel,0,.82,0,.27,.19);sphere(g,a,0,1.08,0,.22,.32,.22);cyl(g,steel,0,1.41,0,.25,.1);}
else if(t.type===4){cyl(g,steel,0,.85,0,.15,.35);sphere(g,a,0,1.15,0,.24);for(let i=0;i<3;i++)cyl(g,a,0,.8+i*.12,0,.26,.04);}
else if(t.type===2){const crystal=new T.Mesh(new T.OctahedronGeometry(.36),a);crystal.position.y=.96;crystal.scale.y=1.45;g.add(crystal);}
else{box(g,steel,0,.83,0,.56,.4,.52);box(g,dark,-.12,1.05,0,.32,.1,.38);const barrels=t.type===1?2:1;for(let j=0;j<barrels;j++){const z=barrels===2?(j-.5)*.23:0;box(g,black,.36,.85,z,.7,.15,.16);box(g,a,.69,.85,z,.09,.1,.11);}if(t.type===3)box(g,a,.02,1.02,0,.35,.05,.35);}
for(let i=0;i<Math.min(t.level,5);i++)box(g,a,-.28+i*.13,.49,.34,.09,.07,.04);
g.position.set(pads[t.col][0],.32,pads[t.col][1]);scene.add(g);return g;}
function enemy(e){const g=new T.Group(),a=enemyColors[e.kind],size=[.82,.65,1.05,1.48][e.kind];box(g,black,0,.34,0,.64,.38,.6);box(g,steel,0,.59,0,.5,.35,.45);box(g,a,-.26,.64,0,.055,.11,.34);for(const z of [-.37,.37]){box(g,dark,0,.23,z,.68,.26,.2);box(g,a,0,.23,z,.38,.05,.21);}if(e.kind===3){box(g,steel,0,.95,0,.45,.28,.45);sphere(g,a,0,1.15,0,.17);}const bar=new T.Group();box(bar,black,0,0,0,.67,.06,.12);const hp=box(bar,a,0,.045,0,.65,.035,.09);bar.position.y=1.38;g.add(bar);g.userData.hp=hp;g.scale.setScalar(size);scene.add(g);return g;}
function sync(map,items,make,update){for(const [k,v] of map)if(!items.includes(k)){scene.remove(v);map.delete(k)}for(const item of items){let v=map.get(item);if(!v){v=make(item);map.set(item,v)}update(v,item)}}
const beam=new T.MeshBasicMaterial({color:0xffffff});const beams=[];const raycaster=new T.Raycaster(),pointer=new T.Vector2();let hovered=null;
const highlight=box(scene,new T.MeshBasicMaterial({color:0x44eaff,transparent:true,opacity:.25,depthWrite:false}),0,.14,0,.94,.025,1.06);highlight.visible=false;
function pick(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(tiles)[0]?.object||null}
canvas.addEventListener('pointermove',e=>{hovered=pick(e);highlight.visible=!!hovered;if(hovered){highlight.position.x=hovered.position.x;highlight.position.z=hovered.position.z;highlight.position.y=.36}});canvas.addEventListener('pointerleave',()=>highlight.visible=false);
let w=0,h=0;
return {pick:e=>pick(e)?.userData.cell,draw(s,first){const nw=canvas.clientWidth,nh=canvas.clientHeight;if(nw!==w||nh!==h){w=nw;h=nh;renderer.setSize(w,h,false);const aspect=w/Math.max(1,h);const half=Math.max(5.5,8.1/aspect);Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half});camera.updateProjectionMatrix();}
sync(towerMap,s.towers,tower,(g,t)=>{if(g.userData.level!==t.level){if(g.userData.level!==undefined){scene.remove(g);g=tower(t);towerMap.set(t,g)}g.userData.level=t.level}g.scale.setScalar(t===first?1.1:1);});
sync(enemyMap,s.enemies,enemy,(g,e)=>{const [x,z,angle]=point(e.progress);g.position.set(x,.08,z);g.rotation.y=Math.PI-angle;g.userData.hp.scale.x=.65*Math.max(0,e.hp/e.max);});
let i=0;for(const a of s.shots){let o=beams[i++];if(!o){o=box(scene,beam.clone(),0,0,0,1,1,1);o.castShadow=false;beams.push(o)}o.visible=true;o.material.color.set(a.color);o.position.set((a.x+a.to)/2,.95,(a.z+a.tz)/2);o.rotation.y=-Math.atan2(a.tz-a.z,a.to-a.x);o.scale.set(Math.hypot(a.to-a.x,a.tz-a.z),.045,.045);}for(;i<beams.length;i++)beams[i].visible=false;
reactor.scale.y=.65+.35*Math.max(0,s.life)/100;renderer.render(scene,camera);}};
}

function createCanvasArena(canvas,types) {
  const ctx=canvas.getContext('2d');
  function position(x,z) {
    return [(x+7)/14*canvas.width,(z+4.5)/9*canvas.height];
  }
  function circle(x,z,radius,color) {
    const [a,b]=position(x,z);
    ctx.beginPath();ctx.fillStyle=color;ctx.arc(a,b,radius,0,Math.PI*2);ctx.fill();
  }
  return {
    pick(event) {
      const box=canvas.getBoundingClientRect();
      const x=(event.clientX-box.left)/box.width*14-7;
      const z=(event.clientY-box.top)/box.height*9-4.5;
      const col=pads.findIndex(([a,b])=>Math.hypot(a-x,b-z)<.66);
      return col<0?null:{lane:0,col};
    },
    draw(state,first) {
      const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      ctx.fillStyle='#14322d';ctx.fillRect(0,0,w,h);
      const scale=Math.min(w/14,h/9);
      ctx.beginPath();route.forEach(([x,z],i)=>{const p=position(x,z);if(i)ctx.lineTo(...p);else ctx.moveTo(...p);});
      ctx.strokeStyle='#9f9168';ctx.lineWidth=scale*.6;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke();
      for(const [x,z] of pads)circle(x,z,scale*.38,'#317e82');
      for(const tower of state.towers)circle(...pads[tower.col],scale*.36,tower===first?'#fff':types[tower.type].color);
      for(const enemy of state.enemies){const [x,z]=point(enemy.progress);circle(x,z,scale*.24,enemy.kind===3?'#ff3f66':'#ffb282');}
      circle(6,-1.95,scale*.42,'#63ebff');
      for(const shot of state.shots){
        ctx.beginPath();ctx.moveTo(...position(shot.x,shot.z));ctx.lineTo(...position(shot.to,shot.tz));ctx.strokeStyle=shot.color;ctx.lineWidth=2;ctx.stroke();
      }
    },
  };
}
