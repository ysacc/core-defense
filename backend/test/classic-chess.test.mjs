import test from 'node:test';
import assert from 'node:assert/strict';
import { classicInitial, classicMove, chessResult, replay } from '../classic-chess.mjs';
import { gridBoard, gridGames, gridMove } from '../../multiplayer/grid-rules.mjs';

test('classic chess starts with ordinary pieces and supports castling and checkmate',()=>{
  const initial=classicInitial();
  assert.deepEqual(initial.board[7],['wr','wn','wb','wq','wk','wb','wn','wr']);
  assert.equal(classicMove(initial,[7,4,7,6]),null);
  const castle=[[6,4,4,4],[1,4,3,4],[7,6,5,5],[0,1,2,2],[7,5,6,4],[0,6,2,5],[7,4,7,6]];
  const completed=castle.reduce((state,move)=>classicMove(state,move),initial);
  assert.equal(completed.board[7][6],'wk');
  assert.equal(completed.board[7][5],'wr');
  const enPassant=[[6,4,4,4],[1,0,2,0],[4,4,3,4],[1,3,3,3],[3,4,2,3]];
  const capture=enPassant.reduce((state,move)=>classicMove(state,move),initial);
  assert.equal(capture.board[2][3],'wp');
  assert.equal(capture.board[3][3],null);
  const mate=[[6,5,5,5],[1,4,3,4],[6,6,4,6],[0,3,4,7]];
  assert.equal(chessResult(replay(mate)),'b');
});

test('four in a row drops pieces into a column and blocks moves after four',()=>{
  const game=gridGames['cuatro-en-linea'];
  let board=gridBoard(game);
  for(let i=0;i<4;i++)board=gridMove(board,game,'w',[0,2]).board;
  assert.deepEqual(board.map(row=>row[2]),[null,null,'w','w','w','w']);
  assert.equal(gridMove(board,game,'b',[0,0]),null);
});
