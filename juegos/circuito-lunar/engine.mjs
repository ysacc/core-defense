const scrambleMoves = {4:5,5:9,6:14};

export function toggle(board,size,index) {
  const next=board.slice();
  const row=Math.floor(index/size);
  const col=index%size;
  for(const [dy,dx] of [[0,0],[-1,0],[1,0],[0,-1],[0,1]]){
    const y=row+dy,x=col+dx;
    if(y>=0 && y<size && x>=0 && x<size) next[y*size+x]=!next[y*size+x];
  }
  return next;
}

export function puzzle(size,key) {
  if(!Object.hasOwn(scrambleMoves,size)) throw new RangeError('Unsupported board size');
  let seed=2166136261;
  for(const character of String(key)) seed=Math.imul(seed^character.charCodeAt(0),16777619);
  seed=seed||1;
  function nextInt(max) {
    seed^=seed<<13;
    seed^=seed>>>17;
    seed^=seed<<5;
    return (seed>>>0)%max;
  }
  const choices=Array.from({length:size*size},(_,i)=>i);
  const scramble=[];
  let board=Array(size*size).fill(false);
  for(let i=0;i<scrambleMoves[size];i++){
    const chosen=choices.splice(nextInt(choices.length),1)[0];
    scramble.push(chosen);
    board=toggle(board,size,chosen);
  }
  if(!board.some(Boolean)){
    scramble.push(0);
    board=toggle(board,size,0);
  }
  return {board,scramble};
}
