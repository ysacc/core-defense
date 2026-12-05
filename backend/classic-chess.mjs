import { Chess } from 'chess.js';
export const coordinate = (row,col) => String.fromCharCode(97+col)+(8-row);
const position = square => [8-Number(square[1]),square.charCodeAt(0)-97];

export function replay(moves){
  const chess=new Chess();
  for(const [r,c,x,y,promotion] of moves)chess.move({
    from:coordinate(r,c),to:coordinate(x,y),promotion:['q','r','b','n'][promotion??0],
  });
  return chess;
}
export function chessBoard(chess){
  return chess.board().map(row=>row.map(piece=>piece?piece.color+piece.type:null));
}
export function destinations(chess,r,c){
  return chess.moves({square:coordinate(r,c),verbose:true}).map(move=>position(move.to));
}
export function chessResult(chess){
  if(chess.isCheckmate())return chess.turn()==='w'?'b':'w';
  return chess.isDraw()?'draw':null;
}
export function classicInitial(){
  return {moves:[],board:chessBoard(new Chess()),result:null};
}
export function classicMove(state,move){
  const chess=replay(state.moves);
  if(chessResult(chess))return null;
  try{
    const [r,c,x,y,promotion]=move;
    chess.move({from:coordinate(r,c),to:coordinate(x,y),promotion:['q','r','b','n'][promotion??0]});
  }catch{return null}
  return {moves:[...state.moves,move],board:chessBoard(chess),result:chessResult(chess)};
}
export function classicBot(chess){
  const sorted=chess.moves({verbose:true}).map(move=>({
    move, score:(move.captured?({p:1,n:3,b:3,r:5,q:9}[move.captured]??0):0)+
      (move.san.endsWith('#')?100:move.san.endsWith('+')?.5:0)+(move.promotion?5:0)+Math.random(),
  })).sort((a,b)=>b.score-a.score);
  const move=sorted[0]?.move;
  return move?[...position(move.from),...position(move.to),Math.max(0,['q','r','b','n'].indexOf(move.promotion))]:null;
}
