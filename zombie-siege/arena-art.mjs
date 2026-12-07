import * as T from '/vendor/three.module.js';

const width = 1200;
const height = 744;
export const groundWidth = 20;
export const groundDepth = 12.4;

function randomSource(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function paintGround(lanePosition) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  const ctx = surface.getContext('2d');
  const random = randomSource(174);
  const x = value => (value / groundWidth + .5) * width;
  const y = value => (value / groundDepth + .5) * height;
  ctx.fillStyle = '#333d3a';
  ctx.fillRect(0, 0, width, height);

  for (let lane = 0; lane < 3; lane++) {
    const z = lanePosition(lane);
    const top = y(z - .88);
    const bottom = y(z + .88);
    ctx.fillStyle = ['#283237','#36352e','#31313b'][lane];
    ctx.fillRect(0, y(z - 1.5), width, 180);
    ctx.fillStyle = '#242827';
    ctx.fillRect(0, top, width, bottom - top);
    ctx.strokeStyle = '#807e65';
    ctx.lineWidth = 2;
    for (const edge of [top+5,bottom-5]) {
      ctx.beginPath();
      ctx.moveTo(0,edge);
      ctx.lineTo(width,edge);
      ctx.stroke();
    }
    ctx.fillStyle = '#797860';
    for (let px = x(-7.3); px < x(8); px += 86) {
      ctx.fillRect(px,y(z)-1,36,2);
    }
    ctx.strokeStyle = '#8d846a';
    ctx.lineWidth = 3;
    for (let px = x(5.8); px < x(8); px += 48) {
      ctx.beginPath();
      ctx.moveTo(px+11,y(z)-10);
      ctx.lineTo(px,y(z));
      ctx.lineTo(px+11,y(z)+10);
      ctx.stroke();
    }
    for (const gate of [-7.95,7.8]) {
      ctx.fillStyle = '#171e1d';
      ctx.fillRect(x(gate)-16,top,32,bottom-top);
      ctx.strokeStyle = '#aa8846';
      ctx.lineWidth = 4;
      for (let py = top+8; py < bottom-7; py += 14) {
        ctx.beginPath();
        ctx.moveTo(x(gate)-14,py);
        ctx.lineTo(x(gate)+14,py-6);
        ctx.stroke();
      }
    }
  }

  const shelterLight = ['76,170,230','234,170,69','170,125,227'];
  for(let lane=0;lane<3;lane++){
    for(const [px,tint] of [[x(-8.05),shelterLight[lane]],[x(8.1),'250,156,69']]){
      const py = y(lanePosition(lane));
      const glow = ctx.createRadialGradient(px,py,8,px,py,105);
      glow.addColorStop(0,'rgba('+tint+',.45)');
      glow.addColorStop(.44,'rgba('+tint+',.21)');
      glow.addColorStop(1,'rgba('+tint+',0)');
      ctx.fillStyle=glow;
      ctx.fillRect(px-105,py-105,210,210);
    }
  }

  for (let i=0;i<32000;i++) {
    ctx.fillStyle = i%3===0 ? 'rgba(198,185,139,.10)' : 'rgba(4,12,11,.14)';
    ctx.fillRect(random()*width,random()*height,1+random()*3,1+random()*2);
  }
  for (let i=0;i<125;i++) {
    const px=random()*width, py=random()*height;
    ctx.strokeStyle='rgba(7,17,15,.23)';
    ctx.lineWidth=.8+random()*1.5;
    ctx.beginPath();
    ctx.moveTo(px,py);
    ctx.lineTo(px+random()*18,py+random()*10);
    ctx.lineTo(px+random()*27,py+random()*22);
    ctx.stroke();
  }
  for (const [px,py,radius] of [[160,120,65],[500,190,65],[850,385,100],[310,565,80],[1040,660,70]]) {
    const stain=ctx.createRadialGradient(px,py,0,px,py,radius);
    stain.addColorStop(0,'rgba(9,19,17,.48)');
    stain.addColorStop(1,'rgba(9,19,17,0)');
    ctx.fillStyle=stain;
    ctx.fillRect(px-radius,py-radius,2*radius,2*radius);
  }
  return surface;
}

const round = new T.CapsuleGeometry(1,1,4,8);
const bevel = new T.CylinderGeometry(.78,1,1,8);
const cone = new T.ConeGeometry(1,1,7);
const pipe = new T.CylinderGeometry(1,1,1,8);
const plane = new T.PlaneGeometry(1,1);
const warningLight = new T.MeshBasicMaterial({color:0xffb452});
const gateTrim = new T.MeshBasicMaterial({color:0xdb8550});

function stencil(parent, text, tint, x, z) {
  const surface = document.createElement('canvas');
  surface.width=256;
  surface.height=80;
  const ctx=surface.getContext('2d');
  ctx.fillStyle=tint;
  ctx.font='bold 46px monospace';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.fillText(text,128,41);
  const texture=new T.CanvasTexture(surface);
  texture.colorSpace=T.SRGBColorSpace;
  const label=new T.Mesh(plane,new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));
  label.position.set(x,.061,z);
  label.rotation.x=-Math.PI/2;
  label.scale.set(1.8,.56,1);
  parent.add(label);
}

export function buildOutpost(terrain, ground, lanes, colors, shapes) {
  const {mesh,box,cyl,orb} = shapes;
  const texture = new T.CanvasTexture(ground);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const floor = new T.Mesh(plane,new T.MeshStandardMaterial({map:texture,roughness:.94}));
  floor.rotation.x=-Math.PI/2;
  floor.scale.set(groundWidth,groundDepth,1);
  floor.receiveShadow=true;
  terrain.add(floor);
  const random=randomSource(6816);
  for (const [lane,z] of lanes.entries()) {
    const team=colors[lane];
    const shelter=new T.Group();
    shelter.position.set(-8.5,0,z);
    terrain.add(shelter);
    box(shelter,0x34433e,0,.15,0,1.25,.29,2.04);
    box(shelter,0x52635d,-.05,.58,0,1.12,.84,1.68);
    mesh(shelter,bevel,0x405751,-.05,1.07,0,.78,.32,1.1).rotation.y=Math.PI/8;
    box(shelter,team,-.04,1.26,0,.82,.035,.13);
    for(let fin=0;fin<4;fin++) box(shelter,0x7b877b,-.36+fin*.12,1.20,-.39,.065,.13,.42);
    box(shelter,0x32423c,-.42,.58,0,.15,.41,.85);
    for(const side of [-1,1]) {
      box(shelter,0x1a2828,.535,.56,side*.45,.055,.26,.38);
      box(shelter,team,.57,.61,side*.45,.018,.052,.29);
      cyl(shelter,0x474640,-.78,.26,side*.85,.16,.50);
    }
    cyl(shelter,0x9da79c,-.36,1.44,.55,.035,.62);
    const antenna=orb(shelter,team,-.36,1.76,.55,.067);
    antenna.material=new T.MeshBasicMaterial({color:team});

    const breach=new T.Group();
    breach.position.set(8.32,0,z);
    terrain.add(breach);
    for (const side of [-1,1]) {
      mesh(breach,bevel,0x63665e,0,.45,side*.87,.34,.86,.28);
      const beacon=cyl(breach,0xffb452,0,.94,side*.87,.10,.14);
      beacon.material=warningLight;
      box(breach,0x56645b,.31,.22,side*.68,.64,.24,.32).rotation.y=side*.23;
    }
    box(breach,0x58635a,0,1.01,0,.36,.14,1.85);
    box(breach,0x242925,0,1.08,0,.48,.06,1.4);
    box(breach,0xdb8550,-.25,1.02,0,.03,.08,1.12).material=gateTrim;

    stencil(terrain,'REF '+(lane+1),['#9ad9ff','#f2ce83','#d8b6ff'][lane],-8.35,z+1.4);
    stencil(terrain,'BRECHA','#d8af74',8.27,z+1.4);
    for(const side of [-1,1]) {
      for(const x of [-7.5,-4.25,1.85,6.45]) {
        const pile = new T.Group();
        pile.position.set(x,.06,z+side*1.65);
        pile.rotation.y=(random()-.5)*.42;
        terrain.add(pile);
        for(let i=0;i<3;i++) {
          mesh(pile,round,0x66674c,(i-1)*.25,.10,0,.09,.27,.11).rotation.z=Math.PI/2;
        }
      }
    }
  }
  for(const [x,z,angle,paint] of [[4.85,-5.35,.21,0x786649],[-3.15,2.05,-.26,0x537471]]) {
    const wreck=new T.Group();
    wreck.position.set(x,.05,z);
    wreck.rotation.y=angle;
    terrain.add(wreck);
    mesh(wreck,bevel,paint,0,.22,0,.65,.30,.38).rotation.y=Math.PI/8;
    box(wreck,0x293b3c,-.03,.45,0,.57,.23,.38);
    box(wreck,paint,-.17,.58,0,.38,.05,.34);
    box(wreck,0x839289,.29,.44,0,.038,.15,.33).rotation.z=.35;
    for(const axle of [-.37,.37]) for(const side of [-1,1]) {
      cyl(wreck,0x202525,axle,.15,side*.31,.15,.12).rotation.x=Math.PI/2;
    }
  }
}

export function defenseModel({kind,color,world,slot,shapes}) {
  const {mesh,box,cyl,orb} = shapes;
  const group=new T.Group();
  world.add(group);
  group.position.set(slot.x,.04,slot.z);
  if(kind==='block') {
    for(const z of [-.27,0,.27]) {
      const sack=mesh(group,round,0x8b7960,0,.19,z,.135,.11,.165);
      sack.rotation.x=Math.PI/2;
    }
    for(const z of [-.17,.17]) mesh(group,round,0xa08863,0,.33,z,.13,.11,.16).rotation.x=Math.PI/2;
  } else if(kind==='mine'||kind==='spike') {
    cyl(group,0x272826,0,.08,0,kind==='mine'?.31:.24,.16);
    if(kind==='mine') {
      mesh(group,bevel,color,0,.16,0,.23,.09,.23);
      orb(group,0xe65c3a,0,.23,0,.055,.035,.055).material=warningLight;
    } else {
      for(const x of [-.16,.16])for(const z of [-.17,0,.17]) {
        mesh(group,cone,color,x,.22,z,.074,.29,.074).rotation.z=.25;
      }
    }
  } else {
    mesh(group,bevel,0x3d514f,0,.11,0,.41,.20,.41);
    cyl(group,0x1d2526,0,.28,0,.29,.25);
    mesh(group,bevel,color,0,.40,0,.28,.08,.28);
    mesh(group,bevel,0x5d706c,0,.59,0,.30,.34,.29);
    if(kind==='chain') {
      for(const y of [.75,.9,1.05]) cyl(group,0xb38aff,0,y,0,.17,.045);
      orb(group,0xb38aff,0,1.18,0,.105).material=new T.MeshBasicMaterial({color:0xb38aff});
    } else {
      const length=kind==='sniper'?.85:kind==='flame'?.44:.61;
      const diameter=['area','gun'].includes(kind)?.14:.078;
      for(const z of kind==='rapid'?[-.12,.12]:[0]) {
        mesh(group,pipe,0x293337,.39,.65,z,diameter,length,diameter).rotation.z=Math.PI/2;
        mesh(group,pipe,color,.36+length/2,.65,z,diameter*1.3,.06,diameter*1.3).rotation.z=Math.PI/2;
      }
    }
  }
  return group;
}

export function infectedModel(kind,world,shapes) {
  const {mesh,orb}=shapes;
  const skin=[0x9da97c,0xc0b37a,0x829365,0xbf986e][kind];
  const coat=[0x56523c,0x834d34,0x4a5c63,0x735365][kind];
  const group=new T.Group();
  world.add(group);
  mesh(group,round,coat,.03,.52,0,.16,.29,.255).rotation.z=-.29;
  orb(group,skin,-.15,.91,0,.16,.19,.16);
  orb(group,0x4d4438,-.25,.82,0,.12,.075,.13);
  for(const z of [-.095,.095]) orb(group,0xffc578,-.245,.94,z,.038,.036,.034).material=warningLight;
  const limbs=[];
  for(const side of [-1,1]) {
    const arm=new T.Group(),leg=new T.Group();
    arm.position.set(-.03,.63,side*.22);
    leg.position.set(.08,.36,side*.13);
    mesh(arm,round,coat,-.13,0,0,.079,.16,.079).rotation.z=-1.23;
    mesh(arm,round,skin,-.36,-.04,0,.060,.15,.060).rotation.z=-1.51;
    mesh(leg,round,0x343b37,0,-.16,0,.073,.13,.074);
    orb(leg,0x292c28,-.055,-.35,0,.12,.065,.075);
    group.add(arm,leg);
    limbs.push({arm,leg,side});
  }
  group.scale.setScalar([1,.82,1.45,1.1][kind]);
  return {group,limbs};
}
