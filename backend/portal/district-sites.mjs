export const homeOrigin = 'https://nexodistrito.lat';
export const gamesOrigin = 'https://games.nexodistrito.lat';
export const districtSites = [
  { id:'home', name:'NexoDistrito', origin:homeOrigin, area:'Portada general' },
  { id:'games', name:'Arcade Nexus', origin:gamesOrigin, area:'Juegos y comunidad' },
  { id:'anime', name:'Anime', origin:'https://anime.nexodistrito.lat', area:'Series y episodios' },
  { id:'manga', name:'Manga', origin:'https://manga.nexodistrito.lat', area:'Manga y manhwa' },
  { id:'news', name:'Noticias', origin:'https://news.nexodistrito.lat', area:'Publicaciones' },
  { id:'wikigames', name:'WikiGames', origin:'https://wikigames.nexodistrito.lat', area:'Guías de videojuegos' },
];
export const districtOrigins = new Set(districtSites.map(site => site.origin));
export const serviceOrigin = 'https://br-square-recipe-bbd2biyf-arcadenexus.compute.c-15.us-east-1.aws.neon.tech';
