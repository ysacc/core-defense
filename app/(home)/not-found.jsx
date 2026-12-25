import { gamePagePromotion } from '../../game-page-promotion.mjs';

export default function NotFound() {
  return <main style={{maxWidth:'44rem', margin:'4rem auto', padding:'0 1rem'}}>
    <h1>Página no encontrada</h1>
    <a href="/">Volver al catálogo</a>
    <section className="game-page-ad" data-ad-slot="module-display" aria-label="Publicidad" hidden/>
    <div dangerouslySetInnerHTML={{__html:gamePagePromotion()}}/>
    <script type="module" src="/ad-display.mjs"/>
    <link rel="stylesheet" href="/page-ad.css"/>
  </main>;
}
