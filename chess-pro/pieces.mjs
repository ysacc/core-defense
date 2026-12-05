import * as THREE from '/vendor/three.module.js';

function lathe(profile) {
  return new THREE.LatheGeometry(profile.map(([radius, height]) => new THREE.Vector2(radius, height)), 48);
}

function model(type, material) {
  const group = new THREE.Group();
  function add(geometry, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  const height = {p:0.73,r:0.87,a:0.94,b:1.02,n:1.01,m:1.10,d:1.13,q:1.14,k:1.24}[type];
  add(lathe([[0,0],[.34,0],[.37,.05],[.35,.12],[.29,.17],[.25,.22],[.16,.26],
    [.115,height-.32],[.21,height-.26],[.23,height-.21],[.17,height-.17],[0,height-.17]]));
  switch(type) {
    case 'p':
      add(new THREE.SphereGeometry(.18,32,24),0,height-.035);
      break;
    case 'r':
      add(new THREE.CylinderGeometry(.255,.19,.19,32),0,height-.09);
      for(let i=0;i<6;i++){
        const angle=i*Math.PI/3;
        const tooth=add(new THREE.BoxGeometry(.13,.16,.13),.20*Math.cos(angle),height+.025,.20*Math.sin(angle));
        tooth.rotation.y=-angle;
      }
      break;
    case 'b':
      add(lathe([[0,0],[.15,0],[.187,.10],[.12,.22],[0,.35]]),0,height-.17);
      add(new THREE.SphereGeometry(.065,24,16),0,height+.18);
      break;
    case 'q':
      add(lathe([[0,0],[.14,0],[.24,.22],[.20,.25],[0,.25]]),0,height-.19);
      for(let i=0;i<8;i++){
        const angle=i*Math.PI/4;
        add(new THREE.SphereGeometry(.046,16,12),.20*Math.cos(angle),height+.06,.20*Math.sin(angle));
      }
      add(new THREE.SphereGeometry(.085,24,16),0,height+.13);
      break;
    case 'k':
      add(new THREE.SphereGeometry(.17,24,16),0,height-.12);
      add(new THREE.BoxGeometry(.095,.32,.105),0,height+.085);
      add(new THREE.BoxGeometry(.27,.085,.105),0,height+.12);
      break;
    case 'a': {
      add(new THREE.SphereGeometry(.17,24,16),0,height-.04);
      const blade=add(new THREE.OctahedronGeometry(.24),0,height+.06,.12);
      blade.scale.set(.45,1.25,.62);
      blade.rotation.z=-.40;
      break;
    }
    case 'm':
      add(new THREE.SphereGeometry(.15,24,16),0,height-.05);
      add(new THREE.OctahedronGeometry(.17),0,height+.14);
      break;
    case 'n':
    case 'd': {
      const neck=add(new THREE.CapsuleGeometry(.15,.18,6,16),-.04,height-.09);
      neck.rotation.z=-.46;
      const muzzle=add(new THREE.CapsuleGeometry(.115,.16,6,16),.10,height+.03);
      muzzle.rotation.z=1.14;
      for(const side of [-1,1]){
        const ear=add(new THREE.ConeGeometry(.061,.19,12),-.09,height+.19,side*.075);
        ear.rotation.z=.30;
        if(type==='d'){
          const wing=add(new THREE.ConeGeometry(.18,.41,3),-.15,height-.06,side*.15);
          wing.rotation.x=side*.95;
          wing.rotation.z=.32;
        }
      }
      break;
    }
  }
  return group;
}

export function renderPieces() {
  const renderer = new THREE.WebGLRenderer({alpha:true,antialias:true});
  renderer.setSize(144,144);
  renderer.setClearColor(0,0);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-.88,.88,.88,-.88,.1,10);
  camera.position.set(2.0,2.1,3.4);
  camera.lookAt(0,.70,0);
  scene.add(new THREE.HemisphereLight(0xe5eeff,0x78798c,2.2));
  for(const [color,intensity,x,y,z] of [[0xffebc9,2,-2,4,3],[0x8ba6ff,1.65,2,2,-3]]){
    const lamp = new THREE.DirectionalLight(color,intensity);
    lamp.position.set(x,y,z);
    scene.add(lamp);
  }
  const result = {};
  for(const [side,color] of [['w',0xf2ce91],['b',0x34446c]]){
    const material = new THREE.MeshStandardMaterial({color,roughness:.38,metalness:.25});
    for(const type of 'kqrbnpdam'){
      const piece = model(type,material);
      scene.add(piece);
      renderer.render(scene,camera);
      result[side+type] = renderer.domElement.toDataURL('image/png').split(',')[1];
      scene.remove(piece);
      for(const mesh of piece.children)mesh.geometry.dispose();
    }
    material.dispose();
  }
  renderer.dispose();
  return result;
}
