// Adsterra Popunder for the approved games catalog only. No synthetic ad clicks,
// custom window.open, or modifications to the provider's script.
export const GAMES_POPUNDER_SRC='https://abscloud.org/1/e8032637344db59b4edad46a773fd857';
export function createPopunderController({origin,pathname,topLevel,document,reload,random=Math.random}){
  const correctPage=origin==='https://games.nexodistrito.lat' && pathname==='/' && topLevel===true;
  let script=null, reloading=false, sample;
  function revoke(){
    if(script && !reloading){
      reloading=true;
      script.remove();
      // Removing a script element does not remove installed event listeners.
      reload();
    }
    return false;
  }
  function sync({permitted,guest,settings}){
    if(!correctPage || !permitted || guest!==true || settings?.enabled!==true ||
      !Number.isInteger(settings.adsterraWeight) || settings.adsterraWeight<0 || settings.adsterraWeight>100)
      return revoke();
    sample ??= random()*100;
    if(sample>=settings.adsterraWeight)return revoke();
    if(reloading)return false;
    if(script)return true;
    script=document.createElement('script');
    script.setAttribute('data-cfasync','false');
    script.src=GAMES_POPUNDER_SRC;
    document.head.appendChild(script);
    return true;
  }
  return {sync,revoke,active:()=>Boolean(script)&&!reloading};
}
