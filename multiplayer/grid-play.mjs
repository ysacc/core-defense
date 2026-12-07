import { onlineChess } from '/chess-pro/online.mjs';
import { gridGames, gridBoard, gridMove, gridResult } from './grid-rules.mjs';

const $=id=>document.getElementById(id);
const slug=document.body.dataset.game;
const game=gridGames[slug];
const tic=slug==='tres-en-raya';
const colors=tic?['X','O']:slug==='gomoku'?['negras','blancas']:['rojas','amarillas'];
const mode=$('tic-mode') ?? $('grid-mode');
const local=$('play');
const boardView=$('match-board');
const info=$('match-status');
let board,turn,remote,lastMove;
const online=onlineChess(state=>{
  if(remote?.version===state.version&&remote.ready===state.ready)return;
  remote=state;
  board=state.board;
  turn=state.turn;
  lastMove=state.lastMove;
  draw();
},{game:slug,page:'/juegos/'+slug+'/',colors});

function draw(){
  const result=gridResult(board,game);
  const waiting=mode.value==='online'&&!remote?.ready;
  boardView.hidden=waiting;
  const canPlay=!result&&!waiting&&(mode.value!=='online'||remote.side===turn);
  info.textContent=waiting?(remote?'Esperando al segundo jugador.':'Crea una sala o únete con un código.')
    :result==='draw'?'Empate.':result?'Victoria: '+colors[result==='w'?0:1]+'.':'Turno: '+colors[turn==='w'?0:1]+'.';
  const current=boardView.querySelector(':focus');
  const focus=current?.dataset.slot;
  const fragment=document.createDocumentFragment();
  for(const [r,row] of board.entries())for(const [c,side] of row.entries()){
    const button=document.createElement('button');
    button.type='button';
    button.className='match-cell';
    if(side)button.dataset.side=side;
    if(lastMove?.[0]===r&&lastMove?.[1]===c)button.classList.add('match-last');
    button.dataset.slot=r+'-'+c;
    button.setAttribute('aria-label',(game.gravity?'Columna '+(c+1)+', fila '+(r+1):'Casilla '+(r*game.columns+c+1))+
      (side?' · '+colors[side==='w'?0:1]:' · vacía'));
    button.textContent=tic&&side?colors[side==='w'?0:1]:'';
    button.disabled=!canPlay||(game.gravity?Boolean(board[0][c]):Boolean(side));
    button.onclick=()=>{
      if(mode.value==='online'){void online.move([r,c],remote.version);return}
      const next=gridMove(board,game,turn,[r,c]);
      if(!next)return;
      ({board,lastMove}=next);
      turn=turn==='w'?'b':'w';
      draw();
    };
    fragment.append(button);
  }
  boardView.replaceChildren(fragment);
  if(focus)boardView.querySelector('[data-slot="'+focus+'"]:not(:disabled)')?.focus({preventScroll:true});
}
function refreshMode(){
  online.leave();
  remote=null;
  lastMove=null;
  board=gridBoard(game);
  turn='w';
  const isOnline=mode.value==='online';
  $('online-room').hidden=!isOnline;
  $('grid-match').hidden=tic&&!isOnline;
  if(local){
    local.hidden=isOnline;
    $('status').hidden=isOnline;
    $('restart').hidden=isOnline;
  }
  if($('match-reset'))$('match-reset').hidden=isOnline;
  if(!tic||isOnline)draw();
  if(isOnline)online.open();
}
mode.addEventListener('change',refreshMode);
if($('match-reset'))$('match-reset').onclick=refreshMode;
const query=new URL(location.href).searchParams;
const room=query.get('room');
if(room||query.get('mode')==='online')mode.value='online';
if(room){$('invite-code').value=room;$('join-private').open=true;}
boardView.style.setProperty('--columns',game.columns);
refreshMode();
