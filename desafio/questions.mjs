export function dailyQuestions(day) {
  let seed=Number(day.replaceAll('-',''));
  function random(max) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed%max;
  }
  return Array.from({length:10},(_,index)=>{
    const a=2+random(24),b=2+random(12),op=index%3;
    return {label:a+[' + ',' × ',' − '][op]+b,answer:op===0?a+b:op===1?a*b:a-b};
  });
}
