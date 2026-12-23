// Official Popunder/OnClick tags; one provider per eligible games catalog page.
// No custom click interception, synthetic ad clicks, or edits to provider code.
import {validDirectConfig} from './sponsor-links.mjs';
export const GAMES_POPUNDER_SRC='https://abscloud.org/1/e8032637344db59b4edad46a773fd857';
export const MONETAG_ONCLICK_SRC='https://al5sm.com/tag.min.js';
export const MONETAG_ONCLICK_ZONE='12550755';

export function createPopunderController({origin,pathname,topLevel,document,reload,random=Math.random}){
  const correctPage=origin==='https://games.nexodistrito.lat' && pathname==='/' && topLevel===true;
  let script=null, provider=null, reloading=false, sample;
  function revoke(){
    if(script && !reloading){
      reloading=true;
      script.remove();
      // Removing a script element does not remove installed listeners.
      reload();
    }
    return false;
  }
  function sync({permitted,guest,settings}){
    const config=validDirectConfig(settings);
    if(!correctPage || permitted!==true || guest!==true || config?.enabled!==true)
      return revoke();
    sample ??= random()*100;
    const next=sample<config.monetagWeight?'monetag':'adsterra';
    if(reloading)return false;
    // Changing provider requires a clean document, not two active scripts.
    if(script)return provider===next || revoke();
    provider=next;
    script=document.createElement('script');
    if(provider==='monetag'){
      script.dataset.zone=MONETAG_ONCLICK_ZONE;
      script.src=MONETAG_ONCLICK_SRC;
    }else{
      script.setAttribute('data-cfasync','false');
      script.src=GAMES_POPUNDER_SRC;
    }
    document.head.appendChild(script);
    return true;
  }
  return {sync,revoke,active:()=>Boolean(script)&&!reloading};
}
