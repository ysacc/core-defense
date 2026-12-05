export const opp=s=>s==='w'?'b':'w',copy=b=>b.map(r=>r.slice()),inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
function pseudo(b,r,c,attack=false){let p=b[r][c];if(!p)return [];let [s,t]=p,o=[];const add=(x,y)=>{if(inside(x,y)&&b[x][y]?.[0]!==s)o.push([x,y])},line=(dx,dy,n)=>{for(let i=1;i<=n;i++){let x=r+i*dx,y=c+i*dy;if(!inside(x,y)||b[x][y]?.[0]===s)break;o.push([x,y]);if(b[x][y])break}};let orth=[[1,0],[-1,0],[0,1],[0,-1]],diag=[[1,1],[1,-1],[-1,1],[-1,-1]];if(t==='p'){let d=s==='w'?-1:1;for(let y of [-1,1])if(inside(r+d,c+y)&&(attack||b[r+d][c+y]?.[0]===opp(s)))o.push([r+d,c+y]);if(!attack&&inside(r+d,c)&&!b[r+d][c]){o.push([r+d,c]);if(r===(s==='w'?6:1)&&!b[r+2*d][c])o.push([r+2*d,c])}}if('rqdmk'.includes(t))orth.forEach(([x,y])=>line(x,y,t==='k'?1:t==='m'?2:7));if('bqmk'.includes(t))diag.forEach(([x,y])=>line(x,y,t==='k'?1:t==='m'?2:7));if('nd'.includes(t))for(let x of [-2,-1,1,2])for(let y of [-2,-1,1,2])if(Math.abs(x)+Math.abs(y)===3)add(r+x,c+y);if(t==='a')diag.forEach(([x,y])=>add(r+2*x,c+2*y));return o}
export function check(b,s){let k;for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(b[r][c]===s+'k')k=[r,c];if(!k)return true;for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(b[r][c]?.[0]===opp(s)&&pseudo(b,r,c,true).some(([x,y])=>x===k[0]&&y===k[1]))return true;return false}
export function apply(b,r,c,x,y){let n=copy(b);n[x][y]=n[r][c];n[r][c]=null;if(n[x][y][1]==='p'&&(x===0||x===7))n[x][y]=n[x][y][0]+'q';return n}
export function legal(b,r,c){return pseudo(b,r,c).filter(([x,y])=>b[x][y]?.[1]!=='k'&&!check(apply(b,r,c,x,y),b[r][c][0]))}
export function all(b,s){let a=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(b[r][c]?.[0]===s)for(let [x,y] of legal(b,r,c))a.push([r,c,x,y]);return a}

export function initialBoard(){
  const board=Array.from({length:8},()=>Array(8).fill(null));
  ['r','a','m','q','k','b','d','r'].forEach((type,column)=>{
    board[0][column]='b'+type;
    board[1][column]='bp';
    board[6][column]='wp';
    board[7][column]='w'+type;
  });
  return board;
}
