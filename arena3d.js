import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
export function createArena(canvas,types){
const renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
const scene=new T.Scene();scene.background=new T.Color(0x101d2d);scene.fog=new T.Fog(0x101d2d,25,65);
const camera=new T.OrthographicCamera(-9,9,5,-5,.1,100);camera.position.set(7,17,19);camera.lookAt(0,0,0);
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
box(scene,black,0,-.55,0,12.5,.9,6.7);box(scene,dark,0,-.13,0,12.2,.25,6.4);
const tiles=[],tileM=[mat(0x344b60,.35),mat(0x293d50,.35)];
for(let l=0;l<5;l++){for(let c=0;c<11;c++){const x=X(114+c*84);if(c>9)continue;const tile=box(scene,tileM[(l+c)%2],x,.035,Z(l),.94,.12,1.06);if(c<8){tile.userData.cell={lane:l,col:c};tiles.push(tile)}box(scene,black,x,.11,Z(l)+.49,.85,.025,.025);}box(scene,cyan,-5.35,.13,Z(l),.045,.045,.9)}
for(const z of [-3.03,3.03]){box(scene,steel,0,.12,z,12,.22,.22);for(let i=-5;i<=5;i++)box(scene,cyan,i,.25,z,.46,.035,.07);}
const reactor=new T.Group();reactor.position.set(-5.2,0,0);scene.add(reactor);box(reactor,dark,0,.25,0,.8,.5,5.55);for(let l=0;l<5;l++){let z=Z(l);cyl(reactor,steel,0,.65,z,.36,.4);sphere(reactor,cyan,0,.95,z,.22,.45,.22);cyl(reactor,black,0,1.39,z,.33,.14);}
const gate=new T.Group();gate.position.x=5.55;scene.add(gate);for(const z of [-2.95,2.95])box(gate,steel,0,1,z,.45,2,.45);box(gate,dark,0,2.05,0,.5,.3,6.25);box(gate,glow(0xff426e),-.26,2.04,0,.04,.08,5.8);
const floor=box(scene,mat(0x152638,.1),0,-1.1,0,100,.1,100);floor.castShadow=false;
const colors=types.map(t=>glow(t.color)),enemyColors=[0xff496e,0xffa445,0xa77bff,0xff164e].map(glow);
const towerMap=new Map(),enemyMap=new Map();const temp=new T.Group();scene.add(temp);
function tower(t){let g=new T.Group(),a=colors[t.type];cyl(g,black,0,.18,0,.43,.22);cyl(g,steel,0,.34,0,.35,.18);cyl(g,a,0,.44,0,.32,.045);cyl(g,dark,0,.61,0,.23,.33);
if(t.type===5){cyl(g,steel,0,.82,0,.27,.19);sphere(g,a,0,1.08,0,.22,.32,.22);cyl(g,steel,0,1.41,0,.25,.1);}
else if(t.type===4){cyl(g,steel,0,.85,0,.15,.35);sphere(g,a,0,1.15,0,.24);for(let i=0;i<3;i++)cyl(g,a,0,.8+i*.12,0,.26,.04);}
else if(t.type===2){const crystal=new T.Mesh(new T.OctahedronGeometry(.36),a);crystal.position.y=.96;crystal.scale.y=1.45;g.add(crystal);}
else{box(g,steel,0,.83,0,.56,.4,.52);box(g,dark,-.12,1.05,0,.32,.1,.38);const barrels=t.type===1?2:1;for(let j=0;j<barrels;j++){const z=barrels===2?(j-.5)*.23:0;box(g,black,.36,.85,z,.7,.15,.16);box(g,a,.69,.85,z,.09,.1,.11);}if(t.type===3)box(g,a,.02,1.02,0,.35,.05,.35);}
for(let i=0;i<Math.min(t.level,5);i++)box(g,a,-.28+i*.13,.49,.34,.09,.07,.04);
g.position.set(X(114+t.col*84),0,Z(t.lane));scene.add(g);return g;}
function enemy(e){const g=new T.Group(),a=enemyColors[e.kind],size=[.82,.65,1.05,1.48][e.kind];box(g,black,0,.34,0,.64,.38,.6);box(g,steel,0,.59,0,.5,.35,.45);box(g,a,-.26,.64,0,.055,.11,.34);for(const z of [-.37,.37]){box(g,dark,0,.23,z,.68,.26,.2);box(g,a,0,.23,z,.38,.05,.21);}if(e.kind===3){box(g,steel,0,.95,0,.45,.28,.45);sphere(g,a,0,1.15,0,.17);}const bar=new T.Group();box(bar,black,0,0,0,.67,.06,.12);const hp=box(bar,a,0,.045,0,.65,.035,.09);bar.position.y=1.38;g.add(bar);g.userData.hp=hp;g.scale.setScalar(size);scene.add(g);return g;}
function sync(map,items,make,update){for(const [k,v] of map)if(!items.includes(k)){scene.remove(v);map.delete(k)}for(const item of items){let v=map.get(item);if(!v){v=make(item);map.set(item,v)}update(v,item)}}
const beam=new T.MeshBasicMaterial({color:0xffffff});const beams=[];const raycaster=new T.Raycaster(),pointer=new T.Vector2();let hovered=null;
const highlight=box(scene,new T.MeshBasicMaterial({color:0x44eaff,transparent:true,opacity:.25,depthWrite:false}),0,.14,0,.94,.025,1.06);highlight.visible=false;
function pick(e){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(tiles)[0]?.object||null}
canvas.addEventListener('pointermove',e=>{hovered=pick(e);highlight.visible=!!hovered;if(hovered){highlight.position.x=hovered.position.x;highlight.position.z=hovered.position.z}});canvas.addEventListener('pointerleave',()=>highlight.visible=false);
let w=0,h=0;
return {pick:e=>pick(e)?.userData.cell,draw(s,first){const nw=canvas.clientWidth,nh=canvas.clientHeight;if(nw!==w||nh!==h){w=nw;h=nh;renderer.setSize(w,h,false);const aspect=w/Math.max(1,h);const half=Math.max(4.6,7.4/aspect);Object.assign(camera,{left:-half*aspect,right:half*aspect,top:half,bottom:-half});camera.updateProjectionMatrix();}
sync(towerMap,s.towers,tower,(g,t)=>{if(g.userData.level!==t.level){if(g.userData.level!==undefined){scene.remove(g);g=tower(t);towerMap.set(t,g)}g.userData.level=t.level}g.scale.setScalar(t===first?1.1:1);});
sync(enemyMap,s.enemies,enemy,(g,e)=>{g.position.set(X(e.x),0,Z(e.lane));g.userData.hp.scale.x=.65*Math.max(0,e.hp/e.max);});
let i=0;for(const a of s.shots){let o=beams[i++];if(!o){o=box(scene,beam.clone(),0,0,0,1,1,1);o.castShadow=false;beams.push(o)}o.visible=true;o.material.color.set(a.color);o.position.set(X((a.x+a.to)/2),.85,Z((a.y-48)/96));o.scale.set(Math.abs(a.to-a.x)/84,.045,.045);}for(;i<beams.length;i++)beams[i].visible=false;
reactor.scale.y=.65+.35*Math.max(0,s.life)/100;renderer.render(scene,camera);}};
}
