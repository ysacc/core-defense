import { opp, check, apply, legal, all, initialBoard } from "/chess-pro/rules.mjs";
import { onlineChess } from "/chess-pro/online.mjs";
const classic=document.body.dataset.rules==='classic';
const standard=classic?await import('/chess-classic.mjs'):null;
let classicState;
let engine;
const optionsFor=(r,c)=>classic?standard.destinations(engine,r,c):legal(b,r,c);
const inCheck=()=>classic?engine.isCheck():check(b,turn);
const outcome=()=>classic?classicState.result:all(b,turn).length?null:inCheck()?opp(turn):'draw';
const $=id=>document.getElementById(id),sym={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟',d:'🐉',a:'⚔',m:'✦'},val={k:1000,q:9,r:5,b:3,n:3,p:1,d:8,a:3,m:4};const names={k:'rey',q:'dama',r:'torre',b:'alfil',n:'caballo',p:'peón',d:'dragón',a:'asesino',m:'mago'};
const square=(r,c)=>String.fromCharCode(97+c)+(8-r);
const board=$('board');
let b,turn,sel,history,over,lastMove,focusIndex=48,epoch=0;function score(b){return b.flat().reduce((n,p)=>n+(p?(p[0]==='b'?1:-1)*val[p[1]]:0),0)}
const mode=$('play-mode');
let remote;
function status(){
  if(mode.value==='online'&&!remote?.ready)return remote?'Esperando al segundo jugador.':'Crea una sala o únete para empezar.';
  if(over)return outcome()!=='draw'
    ? (mode.value==='ai'?(turn==='b'?'¡Ganaste por jaque mate!':'La IA gana por jaque mate.'):(turn==='b'?'Ganan las blancas por jaque mate.':'Ganan las negras por jaque mate.'))
    : 'Tablas por ahogado.';
  const next=mode.value==='ai'?(turn==='w'?'Tu turno':'Turno de la IA'): (turn==='w'?'Turno de las blancas':'Turno de las negras');
  return (inCheck()?'¡Jaque! ':'')+next;
}
function update(animate=false){
  over=Boolean(outcome());
  $('status').textContent=status();
  board.closest('.chess-field').hidden=mode.value==='online'&&!remote?.ready;
  draw(animate);
}
function setClassic(state){
  classicState=state;
  engine=standard.replay(state.moves);
  b=state.board;
}
function move(m){
  if(classic){
    const next=standard.classicMove(classicState,m);
    if(!next)return;
    setClassic(next);
  }else b=apply(b,...m);
  lastMove=m;turn=opp(turn);sel=null;update(true);
}
function ai(){if(over||turn!=='b')return;if(classic){const next=standard.classicBot(engine);if(next)move(next);return}let best=null,v=-Infinity;for(let m of all(b,'b')){let n=apply(b,...m),a=all(n,'w'),q=a.length?Math.min(...a.map(x=>score(apply(n,...x)))):check(n,'w')?10000:0;q+=Math.random()*.08;if(q>v){v=q;best=m}}if(best)move(best)}
function tap(r,c){
  if(over||(mode.value==='ai'&&turn!=='w')||(mode.value==='online'&&(!remote?.ready||turn!==remote.side||online.busy)))return;
  if(sel&&optionsFor(...sel).some(([x,y])=>x===r&&y===c)){
    const next=[...sel,r,c];
    if(classic&&b[sel[0]][sel[1]]?.[1]==='p'&&(r===0||r===7))next.push(Number($('promotion').value));
    if(mode.value==='online'){void online.move(next,remote.version);return}
    history.push({board:b,lastMove,turn,classicState});
    move(next);
    const e=epoch;
    if(mode.value==='ai'&&!over)setTimeout(()=>{if(e===epoch)ai()},250);
    return;
  }
  sel=b[r][c]?.[0]===turn?[r,c]:null;
  draw();
}
function draw(animateMove=false){
  const options=sel?optionsFor(...sel):[];
  const restoreFocus=board.contains(document.activeElement);
  const cells=document.createDocumentFragment();
  const [fromR,fromC,toR,toC]=lastMove??[];
  $('last-move').textContent=lastMove?'Última jugada: '+square(fromR,fromC)+' → '+square(toR,toC):'';
  $('undo').disabled=mode.value==='online'||!history.length;
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const piece=b[r][c], button=document.createElement('button'), index=r*8+c;
    const selected=sel?.[0]===r&&sel?.[1]===c;
    const legalTarget=options.some(([x,y])=>x===r&&y===c);
    const destination=toR===r&&toC===c;
    button.type='button';
    button.tabIndex=index===focusIndex?0:-1;
    button.classList.toggle('dark',Boolean((r+c)%2));
    button.classList.toggle('black',piece?.[0]==='b');
    button.classList.toggle('sel',selected);
    button.classList.toggle('legal',legalTarget);
    button.classList.toggle('capture',Boolean(legalTarget&&piece));
    button.classList.toggle('last',destination||(fromR===r&&fromC===c));
    const label=piece?' · '+names[piece[1]]+' ('+(piece[0]==='w'?'blancas':'negras')+')':' · vacía';
    button.setAttribute('aria-label',square(r,c)+label+(legalTarget?' · destino legal':''));
    button.setAttribute('aria-pressed',String(selected));
    if(piece){
      const image=document.createElement('img');
      image.className='chess-piece'+(animateMove&&destination?' arrived':'');
      image.src='/chess-pro/art/'+piece+'.png';
      image.alt='';
      image.draggable=false;
      image.onerror=()=>image.replaceWith(document.createTextNode(sym[piece[1]]));
      button.append(image);
    }
    button.onfocus=()=>{
      if(focusIndex===index)return;
      board.children[focusIndex].tabIndex=-1;
      focusIndex=index;
      button.tabIndex=0;
    };
    button.onclick=()=>tap(r,c);
    cells.append(button);
  }
  board.replaceChildren(cells);
  if(restoreFocus)board.children[focusIndex].focus({preventScroll:true});
}
board.addEventListener('keydown',event=>{
  const offset={ArrowUp:-8,ArrowDown:8,ArrowLeft:-1,ArrowRight:1}[event.key];
  if(!offset||event.target.parentElement!==board)return;
  event.preventDefault();
  const column=focusIndex%8;
  if((offset===-1&&column===0)||(offset===1&&column===7))return;
  board.children[focusIndex+offset]?.focus();
});
function reset(){
  epoch++;if(classic)setClassic(standard.classicInitial());else b=initialBoard();turn='w';sel=null;over=false;lastMove=null;focusIndex=48;history=[];
  update();
}
const online=onlineChess(state=>{
  const changed=state.version!==remote?.version;
  if(changed){if(classic)setClassic(state);else b=state.board;turn=state.turn;lastMove=state.lastMove;sel=null}
  const ready=state.ready!==remote?.ready;
  remote=state;
  if(changed||ready)update(changed&&Boolean(lastMove));
},classic?{game:'ajedrez-clasico',page:'/juegos/ajedrez-clasico/'}:undefined);
$('reset').onclick=reset;
$('undo').onclick=()=>{
  if(mode.value==='online'||!history.length)return;
  epoch++;const previous=history.pop();
  ({board:b,lastMove,turn}=previous);if(classic)setClassic(previous.classicState);sel=null;update();
};
mode.onchange=()=>{
  online.leave();
  remote=null;
  $('online-room').hidden=mode.value!=='online';
  $('reset').disabled=mode.value==='online';
  reset();
  if(mode.value==='online')online.open();
};
const query=new URL(location.href).searchParams;
const invitation=query.get('room');
if(invitation||query.get('mode')==='online'){mode.value='online';mode.onchange();$('invite-code').value=invitation??'';if(invitation)$('join-private').open=true;}
reset();


import('/nexus-auth.mjs').then(async client=>{
  if(!await client.session())return;
  const profile=await client.api('/me');
  if(profile.chess_skin==='ember')document.body.dataset.chessSkin='ember';
}).catch(()=>{});
