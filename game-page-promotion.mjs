export function gamePagePromotion(edition = 'anime') {
  const manga = edition === 'manga';
  const title = manga ? 'Encuentra tu próximo manga' : 'Encuentra tu próximo anime';
  const category = manga ? 'Manga y manhwa' : 'Anime en español';
  return `<section class="game-page-promotion" aria-label="Explora NexoDistrito" hidden>
    <a class="district-promo-card" href="https://${edition}.nexodistrito.lat/">
      <img src="/art/promo-${edition}.webp" width="80" height="56" alt="" loading="lazy" decoding="async">
      <span><small>${category} · NexoDistrito</small><strong>${title}</strong></span>
      <span class="district-promo-arrow" aria-hidden="true">→</span>
    </a>
  </section>`;
}
