// Provider-independent monetization contract. No provider is active yet.
export const placements = Object.freeze(['home-top','home-sidebar','home-feed','home-bottom','game-bottom','rewarded-game']);
export function createAdManager({enabled=false, provider=null}={}) {
  let busy=false;
  return Object.freeze({
    available(slot) {
      return enabled===true && placements.includes(slot) && provider?.available?.(slot)===true;
    },
    async rewarded() {
      if(busy) return {status:'busy',credits:0};
      if(!enabled || !provider || provider.available?.('rewarded-game')!==true)
        return {status:'unavailable',credits:0};
      busy=true;
      try {
        const result=await provider.showRewarded();
        // A browser callback is never authorization to credit a persistent wallet.
        return {status:result?.viewed===true?'awaiting-verification':'dismissed',credits:0};
      } catch {return {status:'error',credits:0};}
      finally {busy=false;}
    }
  });
}
export const ads=createAdManager();
if(typeof document!=='undefined') {
  document.querySelectorAll('[data-ad-slot]').forEach(el=>{el.hidden=true;});
}
