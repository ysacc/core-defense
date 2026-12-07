export const maps = [
  {energy:9, rows:['S..#...','##.#.#.','...C.#.','.###.#.','.....#E','.#####.','.......']},
  {energy:7, rows:['S...#..','###.#E.','..C.#..','.##.#.#','...C#..','###....','.......']},
  {energy:6, rows:['S..#..E','##.#.#.','..C#C#.','.#...#.','...#...','.#####.','.......']},
];

export function move(map,state,target) {
  const row=Math.floor(target/7),col=target%7;
  const distance=Math.abs(row-Math.floor(state.cell/7))+Math.abs(col-state.cell%7);
  const tile=map.rows[row]?.[col];
  if(state.result||distance!==1||!tile||tile==='#')return state;
  const energy=tile==='C'?map.energy:state.energy-1;
  return {cell:target,energy,steps:state.steps+1,result:tile==='E'?'win':energy===0?'empty':null};
}
