// Providers are adapters. No commercial provider or reward-credit path is enabled.
export const placements = Object.freeze(['home-top','home-sidebar','home-feed','home-bottom','game-bottom','rewarded-game']);
export function createAdManager({ enabled = false, consent = () => false, provider = null, configured = [] } = {}) {
  let busy=false;
  const available = slot => enabled===true && consent()===true && placements.includes(slot) &&
    configured.includes(slot) && provider?.available?.(slot)===true;
  return Object.freeze({
    available,
    async banner(slot, container) {
      if (!available(slot) || slot==='rewarded-game' || !provider.renderBanner) return false;
      const rendered = await provider.renderBanner(slot,container);
      return rendered===true;
    },
    async rewarded() {
      if(busy) return {status:'busy'};
      if(!available('rewarded-game') || !provider.showRewarded) return {status:'unavailable'};
      busy=true;
      try {
        const result=await provider.showRewarded();
        return {status:result?.viewed===true?'awaiting-verification':'dismissed'};
      } catch {return {status:'error'};}
      finally {busy=false;}
    },
  });
}
export const ads=createAdManager();
