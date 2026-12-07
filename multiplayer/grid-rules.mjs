export const gridGames = {
  gomoku: {rows:13,columns:13,goal:5,gravity:false},
  'tres-en-raya': {rows:3,columns:3,goal:3,gravity:false},
  'cuatro-en-linea': {rows:6,columns:7,goal:4,gravity:true},
};

export function gridBoard({rows,columns}) {
  return Array.from({length:rows},()=>Array(columns).fill(null));
}

export function gridResult(board,{goal}) {
  for(const [row,values] of board.entries())for(const [col,side] of values.entries()){
    if(!side)continue;
    for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
      if(Array.from({length:goal-1},(_,i)=>i+1).every(i=>board[row+dr*i]?.[col+dc*i]===side))return side;
    }
  }
  return board.every(row=>row.every(Boolean))?'draw':null;
}

export function gridMove(board,game,side,[row,col]) {
  if(gridResult(board,game)||!board[row]||col>=board[0].length)return null;
  if(game.gravity)row=board.findLastIndex(line=>!line[col]);
  if(row<0||board[row][col]!==null)return null;
  const next=board.map(line=>line.slice());
  next[row][col]=side;
  return {board:next,lastMove:[row,col]};
}
