export const partnerProviders = {
  playgama: {name:'Playgama', hosts:['playgama.com','www.playgama.com'], frame:'playgama.com', path:/^\/export\/game\/[a-z0-9-]+\/?$/},
  gamepix: {name:'GamePix', hosts:['gamepix.com','www.gamepix.com','play.gamepix.com'], frame:'play.gamepix.com', path:/^\/[a-z0-9/_-]+$/i},
  gamedistribution: {name:'GameDistribution',hosts:['gamedistribution.com','www.gamedistribution.com','html5.gamedistribution.com'],frame:'html5.gamedistribution.com',path:/^\/[a-f0-9]{32}\/?$/i},
  gamemonetize: {name:'GameMonetize',hosts:['gamemonetize.com','www.gamemonetize.com','html5.gamemonetize.com'],frame:'html5.gamemonetize.com',path:/^\/[a-z0-9_-]+\/?$/i},
  lifesim: {name:'LifeSim',hosts:['lifesim.com'],frame:'lifesim.com',path:/^\/embed\/[a-z0-9-]+\/?$/},
  y8: {name:'Y8',hosts:['y8.com','www.y8.com','es.y8.com'],frame:'www.y8.com',path:/^\/embed\/[a-z0-9_-]+\/?$/i},
};
