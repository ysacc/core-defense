export const creatorId = 1516267325;
// IDs y portadas contrastados con games.roblox.com y thumbnails.roblox.com.
// La edad mínima editorial indicada por el propietario es 16; Roblox decide el acceso final.
export const robloxGames = [
  ['rivals-arena','RIVALS Arena','83301452931875','10796755687','Acción','Compite en duelos por equipos en arenas futuristas, equipa armas y practica contra bots.','43f6a5a84a93729a5c0637297fe73482'],
  ['jardin-mutante','Jardín Mutante','136848953524355','10796679117','Simulación','Cultiva plantas mutantes, mejora tu parcela y defiende el jardín cuando cae la noche.','f3bdc58330df7ea6934ab7122c7a0bed'],
  ['tsunami-de-comida','Tsunami de Comida','96402016366427','10796426105','Supervivencia','Recoge comida, crece y busca terreno alto para sobrevivir a las olas.','ce0f916647ff96561a571421626666c1'],
  ['brainrot-egg-heist','Brainrot Egg Heist','129580543542587','10796140883','Simulación','Colecciona criaturas Brainrot, descubre huevos y progresa con ingresos virtuales.','61b6944e6d11715406fff8ba7bc3d7cb'],
  ['escape-rush','Escape Rush','72493949558408','10796117828','Arcade','Salta entre plataformas, esquiva láseres y supera treinta distritos sobre una ciudad neón.','1f385f842d0b6a31ec57177a46c35b4c'],
].map(([slug,title,placeId,universeId,category,description,image])=>({
  slug:'roblox-'+slug, id:slug, title, placeId, universeId, creatorId, category, description,
  url:'/roblox/'+slug+'/', playUrl:'https://www.roblox.com/games/'+placeId+'/',
  cover:'https://tr.rbxcdn.com/180DAY-'+image+'/768/432/Image/Png/noFilter',
  minimumAge:16, published:true, promoted:true, platform:'roblox', provider:'Roblox',
}));

export function catalogTiles(games = robloxGames) {
  return games.filter(game=>game.published).map(game=>({...game,
    categoryName:game.category, category:game.category.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase(),
  }));
}

