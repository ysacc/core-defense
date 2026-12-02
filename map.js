export const route=[[-6,2.15],[-4.1,2.15],[-3.4,1.45],[-3.4,-1.65],[-2.7,-2.35],[-.8,-2.35],[-.1,-1.65],[-.1,1.55],[.6,2.25],[2.3,2.25],[3,1.55],[3,-1.25],[3.7,-1.95],[6,-1.95]];
export const pads=[[-5,-.1],[-2,0],[-2,1.7],[-1,-.8],[1.4,-1.6],[1.4,.3],[4.55,.1],[4.7,2],[0,-3.35],[-4.9,-2.2],[2.1,3.35],[5.1,-3.25]];
const lengths=route.slice(1).map((b,i)=>Math.hypot(b[0]-route[i][0],b[1]-route[i][1]));export const total=lengths.reduce((a,b)=>a+b,0);
export function point(d){let i=0;while(i<lengths.length-1&&d>lengths[i]){d-=lengths[i++]}const a=route[i],b=route[i+1],t=Math.max(0,Math.min(1,d/lengths[i]));return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,Math.atan2(b[1]-a[1],b[0]-a[0])];}
