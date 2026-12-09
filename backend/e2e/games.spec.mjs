import { test, expect } from '@playwright/test';

const controls = {
  overdrive: ['#start','#phase',/COMBATE/],
  'zombie-siege': ['#start','#phase',/OLEADA|COMBATE|BATALLA/i],
  'chess-pro': ['#undo','#board',64],
  '2048': ['#play .controls button','#play .tile',16],
  memoria: ['#play .tile','#play .tile',16],
  'tres-en-raya': ['#play .tile','#play .tile',9],
  buscaminas: ['#play .mine','#play .mine',81],
  snake: ['#play .controls button','#play canvas',1],
  sudoku: ['#new','#board button',81],
  'block-puzzle': ['#area .cell','#area .cell',64],
  solitaire: ['#area button','#area button',null],
  'merge-monsters': ['#area .cell','#area .cell',16],
  'idle-business': ['#area button','#area button',6],
  'word-search': ['#area .cell','#area .cell',100],
  'space-survivor': ['#new','#area canvas',1],
};
const framed=new Set(['overdrive','zombie-siege','chess-pro']);
for (const [slug,[control,target,expected]] of Object.entries(controls)) {
  test(slug+' loads and accepts game input',async({page})=>{
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('/juegos/'+slug+'/');
    await expect(page.getByRole('link',{name:'Privacidad'})).toHaveCount(0);
    const outsideDomainLinks=await page.locator('a').evaluateAll(anchors=>anchors.map(anchor=>anchor.href).filter(href=>{
      const {hostname}=new URL(href,location.href);
      return hostname!==location.hostname && hostname!=='nexodistrito.lat' && !hostname.endsWith('.nexodistrito.lat');
    }));
    expect(outsideDomainLinks).toEqual([]);
    await expect(page.locator('.nexus-game-tools')).toBeVisible();
    await page.getByText('Guía rápida',{exact:true}).click();
    await expect(page.locator('.nexus-game-tools details').first().locator('p')).toBeVisible();
    const game=framed.has(slug)?page.frameLocator('iframe'):page;
    if(slug==='chess-pro'){
      const squares=game.locator('#board').locator(':scope > *');
      await expect(squares).toHaveCount(64);
      await squares.nth(48).click();
      await squares.nth(40).click();
      await game.locator(control).click();
      await expect(squares).toHaveCount(64);
    } else {
      await game.locator(control).first().click();
      const result=game.locator(target);
      if (expected instanceof RegExp) await expect(result).toHaveText(expected);
      else if(expected!==null)await expect(result).toHaveCount(expected);
      else await expect(result.first()).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
}

test('Sudoku optional casual help applies one clue to an owned item',async({page})=>{
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',
    body:`export async function session(){return {id:'fixture'};}
      export async function api(path){
        if(path==='/me/purchases')return [{item_slug:'sudoku-hint'}];
        if(path.includes('/progress/'))throw Object.assign(new Error('not found'),{status:404});
        return {};
      }`,
  }));
  await page.goto('/juegos/sudoku/');
  const help=page.getByRole('button',{name:'Usar pista casual'});
  await expect(help).toBeVisible();
  const board=page.locator('#board button');
  const before=(await board.allTextContents()).filter(Boolean).length;
  await help.click();
  await expect(page.locator('#status')).toContainText('Pista aplicada');
  expect((await board.allTextContents()).filter(Boolean)).toHaveLength(before+1);
  await help.click();
  await expect(page.locator('#status')).toContainText('ya no está disponible');
  expect((await board.allTextContents()).filter(Boolean)).toHaveLength(before+1);
});

test('Buscaminas changes the mine count in expert mode',async({page})=>{
  await page.goto('/juegos/buscaminas/');
  await page.getByLabel('Dificultad').selectOption('18');
  await expect(page.locator('#status')).toContainText('18 minas');
  await page.locator('#play .mine').first().click();
  await expect(page.locator('#status')).toContainText('/63');
});

test('2048 resumes the exact local board and reports a complete defeat',async({page})=>{
  await page.addInitScript(()=>{
    if(localStorage.getItem('seeded-2048'))return;
    localStorage.setItem('seeded-2048','yes');
    localStorage.setItem('nexus-2048-board-v1',JSON.stringify({
      schema:1,score:200,tiles:[2,2,8,16,32,64,128,256,4,8,16,32,64,128,256,512],
    }));
    Math.random=()=>0;
  });
  await page.goto('/juegos/2048/');
  await expect(page.locator('#status')).toContainText('Puntos: 200');
  await page.locator('#play .controls button').first().click();
  await expect(page.locator('#status')).toContainText('Fin de partida');
  const board=await page.locator('#play .tile').allTextContents();
  await page.reload();
  await expect(page.locator('#status')).toContainText('Puntos: 204');
  expect(await page.locator('#play .tile').allTextContents()).toEqual(board);
  await page.locator('#restart').click();
  await expect(page.locator('#status')).toContainText('Puntos: 0');
});

test('Memoria completes all eight pairs',async({page})=>{
  await page.addInitScript(()=>{Math.random=()=>0.9999;});
  await page.goto('/juegos/memoria/');
  const tiles=page.locator('#play .tile');
  for(let i=0;i<16;i++)await tiles.nth(i).click();
  await expect(page.locator('#status')).toContainText('¡Completado en 8 intentos!');
});

test('2048 automatically restores a cloud board on a fresh device',async({page})=>{
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',
    body:`export async function session(){return {id:'fixture'};}
      export async function api(path){
        if(path.includes('/progress/'))return {version:3,state:{record:240,board2048:{
          schema:1,score:240,tiles:[2,4,8,16,0,0,0,0,0,0,0,0,0,0,0,0]}}};
        return {};
      }`,
  }));
  await page.goto('/juegos/2048/');
  await expect(page.getByRole('button',{name:'Recuperar progreso'})).toHaveCount(0);
  await expect(page.locator('#status')).toContainText('Puntos: 240');
  await expect(page.locator('#play .tile').nth(3)).toHaveText('16');
});

test('Circuito Lunar restores the daily board, solves it and changes practice size',async({page})=>{
  const {puzzle}=await import('../../juegos/circuito-lunar/engine.mjs');
  const utc='2026-12-04';
  await page.clock.setFixedTime(new Date(utc+'T12:00:00.000Z'));
  await page.goto('/juegos/circuito-lunar/');
  const cells=page.locator('#board button');
  await expect(cells).toHaveCount(25);
  const moves=puzzle(5,utc).scramble;
  await cells.nth(moves[0]).click();
  await expect(page.locator('#counters')).toContainText('1 pulsación');
  await page.reload();
  await expect(page.locator('#counters')).toContainText('1 pulsación');
  await page.locator('#undo').click();
  await expect(page.locator('#counters')).toContainText('0 pulsaciones');
  for(const move of moves){
    if(await cells.first().isDisabled())break;
    await cells.nth(move).click();
  }
  await expect(page.locator('#play-status')).toContainText('¡Circuito apagado!');
  await expect(page.locator('#daily-best')).toContainText('Mejor reto de hoy:');
  await page.locator('#mode').selectOption('6');
  await expect(cells).toHaveCount(36);
  await expect(page.locator('#new-puzzle')).toBeVisible();
});

for (const reducedMotion of ['no-preference','reduce']) {
  test('Tres en raya respects motion preference: '+reducedMotion,async({page})=>{
    await page.emulateMedia({reducedMotion});
    await page.addInitScript(()=>{
      const animate=Element.prototype.animate;
      window.tileAnimations=0;
      Element.prototype.animate=function(...args){
        if(this.classList.contains('tile'))window.tileAnimations++;
        return animate.apply(this,args);
      };
    });
    const bundle=page.waitForResponse(response=>response.url().endsWith('/game-motion.mjs'));
    await page.goto('/juegos/tres-en-raya/');
    expect((await bundle).ok()).toBe(true);
    const tile=page.locator('#play .tile').first();
    await tile.click();
    await expect(tile).toHaveText('X');
    const animations=await page.evaluate(()=>window.tileAnimations);
    expect(animations).toBe(reducedMotion==='reduce'?0:2);
  });
}

test('Chess Pro shows coordinates, renders pieces without WebGL and supports keyboard moves',async({page})=>{
  await page.goto('/chess-pro/');
  await expect(page.locator('.files span')).toHaveText(['a','b','c','d','e','f','g','h']);
  await expect(page.locator('.ranks span')).toHaveText(['8','7','6','5','4','3','2','1']);
  const board=page.locator('#board');
  await expect(board.locator('img')).toHaveCount(32);
  await expect.poll(()=>board.locator('img').evaluateAll(images=>images.every(image=>image.complete&&image.naturalWidth>0))).toBe(true);
  const pawn=board.getByRole('button',{name:'e2 · peón (blancas)',exact:true});
  await pawn.focus();
  await pawn.press('Enter');
  await expect(pawn).toHaveAttribute('aria-pressed','true');
  const target=board.getByRole('button',{name:'e3 · vacía · destino legal',exact:true});
  await pawn.press('ArrowUp');
  await expect(target).toBeFocused();
  await target.press('Enter');
  await expect(board.getByRole('button',{name:'e3 · peón (blancas)',exact:true})).toBeVisible();
  await expect(board.locator('button.last')).toHaveCount(2);
  await expect(page.locator('#last-move')).toContainText('Última jugada:');
  await page.getByRole('button',{name:'Deshacer turno'}).click();
  await expect(pawn).toBeVisible();
  await expect(page.locator('#last-move')).toBeEmpty();
});

test('Chess Pro allows both colors to move locally and undoes a single turn',async({page})=>{
  await page.goto('/chess-pro/');
  await page.getByLabel('Modo de juego').selectOption('local');
  const square=(name)=>page.locator('#board').getByRole('button',{name:new RegExp('^'+name+' ·')});
  await square('e2').click();
  await square('e4').click();
  await expect(page.locator('#status')).toHaveText('Turno de las negras');
  await square('e7').click();
  await square('e5').click();
  await expect(page.locator('#status')).toHaveText('Turno de las blancas');
  await page.getByRole('button',{name:'Deshacer turno'}).click();
  await expect(square('e7')).toHaveAccessibleName('e7 · peón (negras)');
  await expect(square('e4')).toHaveAccessibleName('e4 · peón (blancas)');
});

test('Tres en raya allows two people to alternate without the computer',async({page})=>{
  await page.goto('/juegos/tres-en-raya/');
  await page.getByLabel('Modo de juego').selectOption('local');
  const tiles=page.locator('#play .tile');
  await tiles.first().click();
  await expect(page.locator('#status')).toHaveText('Turno: O');
  await expect(tiles.nth(4)).toHaveText('·');
  await tiles.nth(4).click();
  await expect(tiles.nth(4)).toHaveText('O');
});

test('Chess Pro online creates an invitation and refreshes after the second player joins',async({page})=>{
  const id='0a000000-1111-4444-8888-aaaaaaaaaaaa';
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',body:`
      import { initialBoard,apply } from '/chess-pro/rules.mjs';
      export async function session(){return {id:'fixture'};}
      export async function api(path,options={}){
        const board=initialBoard();
        if(path==='/chess/rooms')return {id:'${id}',side:'w',ready:false,board,turn:'w',version:0};
        if(options.method==='PUT'){
          const {move,version}=options.body;
          if(version!==0 || move.join(',')!=='6,4,4,4')throw Error('unexpected move');
          return {id:'${id}',side:'w',ready:true,board:apply(board,...move),turn:'b',version:1,lastMove:move};
        }
        return {id:'${id}',side:'w',ready:true,board,turn:'w',version:0};
      }
    `,
  }));
  await page.goto('/chess-pro/');
  await page.getByLabel('Modo de juego').selectOption('online');
  await page.getByRole('button',{name:'Crear sala privada'}).click();
  await expect(page.locator('#room-link')).toHaveAttribute('href',new RegExp('/chess-pro/\\?room='+id+'$'));
  await expect(page.locator('#status')).toHaveText('Esperando al segundo jugador.');
  await expect(page.locator('#status')).toHaveText('Turno de las blancas');
  await page.getByRole('button',{name:'e2 · peón (blancas)',exact:true}).click();
  await page.getByRole('button',{name:'e4 · vacía · destino legal',exact:true}).click();
  await expect(page.getByRole('button',{name:'e4 · peón (blancas)',exact:true})).toBeVisible();
  await expect(page.locator('#status')).toHaveText('Turno de las negras');
});

test('Chess Pro keeps the invitation when sending a signed-out player to the account page',async({page})=>{
  const id='0a000000-1111-4444-8888-aaaaaaaaaaaa';
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',body:'export async function session(){return null;} export async function api(){}',
  }));
  await page.goto('/chess-pro/?room='+id);
  await page.getByRole('button',{name:'Unirse'}).click();
  await expect(page.getByText('Inicia sesión para jugar en línea.')).toBeVisible();
  await expect(page.getByRole('link',{name:'Iniciar sesión'})).toHaveAttribute('href',new RegExp('/cuenta/\\?chess='+id+'$'));
});

test('account signs in through the same origin and returns to the invited chess room',async({page})=>{
  const id='0a000000-1111-4444-8888-aaaaaaaaaaaa';
  let signedIn=false;
  await page.route('**/identity/**',async route=>{
    const pathname=new URL(route.request().url()).pathname;
    const user={id:'test',email:'qa@example.invalid',name:'Test',emailVerified:true};
    if(pathname==='/identity/sign-in/email'){
      signedIn=true;
      return route.fulfill({json:{user}});
    }
    if(pathname==='/identity/get-session')return route.fulfill({json:signedIn?{user,session:{id:'session'}}:null});
    return route.fulfill({status:404,json:{}});
  });
  await page.goto('/cuenta/?chess='+id);
  const form=page.locator('#session-form');
  await form.locator('[name=email]').fill('qa@example.invalid');
  await form.locator('[name=password]').fill('fixture-password');
  await form.getByRole('button',{name:'Iniciar sesión'}).click();
  await expect(page).toHaveURL(new RegExp('/chess-pro/\\?mode=online&room='+id+'$'));
  await expect(page.getByLabel('Código de invitación')).toHaveValue(id);
});

test('classic chess and four in a row are playable locally',async({page})=>{
  await page.goto('/juegos/ajedrez-clasico/');
  await expect(page.getByRole('button',{name:'b1 · caballo (blancas)',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:/dragón|asesino|mago/})).toHaveCount(0);
  await page.getByLabel('Modo de juego').selectOption('local');
  await page.getByRole('button',{name:'e2 · peón (blancas)',exact:true}).click();
  await page.getByRole('button',{name:'e4 · vacía · destino legal',exact:true}).click();
  await expect(page.getByRole('button',{name:'e4 · peón (blancas)',exact:true})).toBeVisible();

  await page.goto('/juegos/cuatro-en-linea/');
  const grid=page.locator('#match-board');
  await expect(grid.getByRole('button')).toHaveCount(42);
  await grid.getByRole('button',{name:'Columna 1, fila 1 · vacía',exact:true}).click();
  await expect(grid.getByRole('button',{name:'Columna 1, fila 6 · rojas',exact:true})).toBeVisible();
  await page.getByLabel('Modo de juego').selectOption('online');
  await expect(page.getByRole('button',{name:'Crear sala privada'})).toBeVisible();
});

test('the public lobby joins in one click and private rooms expose a short invitation',async({page})=>{
  const id='0a000000-1111-4444-8888-aaaaaaaaaaaa';
  const code='abcDEF456_az';
  await page.route('**/api/chess/rooms',route=>route.fulfill({json:[{id,host:'Rival Nexus'}]}));
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',body:`
      import { initialBoard } from '/chess-pro/rules.mjs';
      export async function session(){return {id:'fixture'};}
      export async function api(path){
        const joining=path.endsWith('/join');
        return {id:'${id}',side:joining?'b':'w',public:joining,invite:joining?null:'${code}',
          ready:joining,board:initialBoard(),turn:'w',version:0};
      }
    `,
  }));
  await page.goto('/chess-pro/');
  await page.getByLabel('Modo de juego').selectOption('online');
  await page.getByRole('button',{name:'Unirme a la sala de Rival Nexus'}).click();
  await expect(page.locator('#room-message')).toHaveText('Juegas con negras.');
  await expect(page.getByRole('link',{name:'Abrir enlace de invitación'})).toBeHidden();
  await page.getByRole('button',{name:'Volver a las salas'}).click();
  await page.getByRole('button',{name:'Crear sala privada'}).click();
  await expect(page.getByRole('link',{name:'Abrir enlace de invitación'})).toHaveAttribute('href',new RegExp('/r/'+code+'$'));
});

test('classic multiplayer bypasses the old room client and recovers from a mismatched room',async({page})=>{
  const id='0a000000-1111-4444-8888-aaaaaaaaaaaa';
  let staleRequested=false;
  await page.route('**/chess-pro/online.mjs',route=>{
    staleRequested=true;
    return route.abort();
  });
  await page.route('**/api/multiplayer/ajedrez-clasico/rooms',route=>route.fulfill({json:[]}));
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',body:`
      import { classicInitial } from '/chess-classic.mjs';
      let attempts=0;
      export async function session(){return {id:'fixture'};}
      export async function api(path,options={}){
        if(path!=='/multiplayer/ajedrez-clasico/rooms/public'||options.method!=='POST')throw new Error('Wrong game endpoint');
        const room={id:'${id}',side:'w',ready:false,public:true,turn:'w',version:0};
        const initial=classicInitial();
        if(++attempts===1)return {...room,game:'chess-pro',board:initial.board};
        return {...room,...initial,game:'ajedrez-clasico'};
      }
    `,
  }));
  await page.goto('/juegos/ajedrez-clasico/');
  await page.getByLabel('Modo de juego').selectOption('online');
  const create=page.getByRole('button',{name:'Crear sala pública'});
  await create.click();
  await expect(page.locator('#room-message')).toContainText('La sala no coincide');
  await expect(create).toBeEnabled();
  await create.click();
  await expect(page.locator('#room-message')).toHaveText('Juegas con blancas.');
  await expect(page.locator('#status')).toHaveText('Esperando al segundo jugador.');
  expect(staleRequested).toBe(false);
});

test('the desktop game uses more width and puts the guide beside the board',async({page})=>{
  await page.setViewportSize({width:1440,height:950});
  await page.goto('/juegos/ajedrez-clasico/');
  const board=page.locator('.chess-field');
  const guide=page.locator('.game-tips');
  await expect(board).toBeVisible();
  await expect(guide).toBeVisible();
  const boardBox=await board.boundingBox(), guideBox=await guide.boundingBox();
  expect(boardBox.width).toBeGreaterThan(690);
  expect(guideBox.x).toBeGreaterThan(boardBox.x+boardBox.width);
  await expect(page.getByLabel('Modo de juego')).toHaveCSS('appearance','none');
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect((await guide.boundingBox()).y).toBeGreaterThan((await board.boundingBox()).y);
});

test('Click Sprint counts touch input for ten seconds and keeps the record after reload',async({browser,baseURL})=>{
  const context=await browser.newContext({baseURL,hasTouch:true,viewport:{width:390,height:844}});
  const page=await context.newPage();
  try {
    await page.clock.install();
    await page.goto('/juegos/click-sprint/');
    await page.getByRole('button',{name:'Empezar'}).tap();
    const target=page.getByRole('button',{name:'Toca o haz clic aquí'});
    for(let i=0;i<3;i++)await target.tap();
    await expect(page.locator('#clicks')).toHaveText('3');
    await page.clock.fastForward(10100);
    await expect(target).toBeDisabled();
    await expect(page.locator('#status')).toContainText('Nuevo récord personal');
    await page.reload();
    await expect(page.locator('#best')).toHaveText('3');
    await expect(page.getByRole('heading',{name:'Ranking del juego'})).toBeVisible();
  } finally { await context.close(); }
});

test('personal records appear and save and submit automatically with a session',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('nexus-best-click-sprint','18'));
  await page.route('**/nexus-auth.mjs',route=>route.fulfill({
    contentType:'text/javascript',body:`
      export async function session(){return {id:'auto-progress-fixture'};}
      export async function api(path,options={}){
        const response=await fetch('/api'+path,{method:options.method,body:JSON.stringify(options.body)});
        if(!response.ok)throw Object.assign(new Error('fixture'),{status:response.status});
        return response.json();
      }
    `,
  }));
  let saved=0,submitted=0;
  await page.route('**/api/**',route=>{
    const request=route.request(), pathname=new URL(request.url()).pathname;
    if(pathname==='/api/me/progress/click-sprint'){
      if(request.method()==='GET')return route.fulfill({json:{state:{record:12},version:1}});
      expect(request.postDataJSON()).toEqual({state:{record:18},version:1});saved++;
      return route.fulfill({json:{state:{record:18},version:2}});
    }
    if(pathname==='/api/games/click-sprint/scores'&&request.method()==='POST'){
      expect(request.postDataJSON()).toEqual({score:18,bestOnly:true});submitted++;
      return route.fulfill({status:201,json:{score:'18',verified:false}});
    }
    return route.fulfill({json:[]});
  });
  await page.goto('/juegos/click-sprint/');
  await expect(page.locator('.nexus-personal-record')).toHaveText('Récord personal: 18 clics');
  await expect.poll(()=>[saved,submitted]).toEqual([1,1]);
  await expect(page.getByRole('button',{name:/Guardar progreso|Enviar récord|Recuperar progreso/})).toHaveCount(0);
});

test('Zombie Siege fits a phone and supports building, pausing and restarting', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844});
  await page.goto('/zombie-siege/');
  const board = page.locator('#board');
  await expect(board).toBeVisible();
  expect(await page.locator('body').evaluate(body => body.scrollWidth)).toBe(390);
  await page.getByRole('button', {name: /Barricada/}).click();
  await board.press('Enter');
  await expect(page.locator('#notice')).toHaveText('Barricada desplegada.');
  await expect(page.locator('#players strong').first()).toHaveText('90 monedas');
  await page.getByRole('button', {name: 'Iniciar oleada'}).click();
  await page.getByRole('button', {name: 'Pausa'}).click();
  await expect(page.locator('#phase')).toHaveText('En pausa');
  await page.getByRole('button', {name: 'Reanudar'}).click();
  await expect(page.locator('#phase')).toHaveText('Combate');
  await page.getByRole('button', {name: 'Nueva partida'}).click();
  await expect(page.locator('#players strong').first()).toHaveText('100 monedas');

  await page.setViewportSize({width: 844, height: 390});
  const landscapeBoard = await board.boundingBox();
  const arsenal = await page.locator('.arsenal').boundingBox();
  expect(landscapeBoard.width).toBeGreaterThan(640);
  expect(arsenal.x).toBeGreaterThan(landscapeBoard.x);
  expect(await page.locator('body').evaluate(body => body.scrollWidth)).toBe(844);
  await page.getByRole('button', {name: /Barricada/}).click();
  await board.press('Enter');
  await expect(page.locator('#notice')).toHaveText('Barricada desplegada.');
});

test('Multijugador opens Gomoku online and lets guests switch to a local board', async ({page}) => {
  await page.goto('/multiplayer/');
  await page.getByRole('link', {name: 'Gomoku'}).click();
  await expect(page.locator('#grid-mode')).toHaveValue('online');
  await expect(page.getByRole('heading', {name: 'Salas disponibles'})).toBeVisible();
  await page.locator('#grid-mode').selectOption('local');
  const cells = page.locator('#match-board button');
  await expect(cells).toHaveCount(169);
  await cells.last().click();
  await expect(cells.last()).toHaveAttribute('data-side', 'w');
});

test('Zombie Siege synchronizes a guest defense and a host wave across two browsers', async ({browser,baseURL}) => {
  let version = 0;
  let ready = false;
  let updatedAt = 0;
  let board = [];
  let commands = [];
  const id = 'b627e145-cb26-4492-946f-51b9f1059855';
  const host = await browser.newPage();
  const guest = await browser.newPage();
  for (const [side,page] of [['w',host],['b',guest]]) {
    await page.route('**/nexus-auth.mjs',route=>route.fulfill({
      contentType:'text/javascript',
      body:`export async function session(){return {id:'${side}'}};export async function api(path,opts={}){
        const response=await fetch('/api'+path,{method:opts.method||'GET',headers:{'content-type':'application/json'},body:opts.body?JSON.stringify(opts.body):undefined});
        return response.json();
      }`,
    }));
    await page.route('**/api/multiplayer/zombie-siege/rooms**', async route=>{
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (path.endsWith('/join')) ready = true;
      if (path.endsWith('/snapshot')) {
        const {snapshot,acknowledged}=request.postDataJSON();
        board=[snapshot];
        updatedAt=Date.now();
        commands=commands.filter(command=>!acknowledged.includes(command.id));
        version++;
      }
      if (path.endsWith('/command')) {
        commands.push({...request.postDataJSON(),id:'a'.repeat(24)});
        version++;
      }
      const state={id,game:'zombie-siege',public:true,side,ready,version,board,updatedAt,commands:side==='w'?commands:[]};
      await route.fulfill({json:path.endsWith('/rooms') && request.method()==='GET'?[{id,host:'Anfitrión'}]:state});
    });
    await page.goto(baseURL+'/zombie-siege/?mode=online');
  }
  await host.getByRole('button',{name:'Crear sala pública'}).click();
  await expect(host.locator('#room-message')).toHaveText('Esperando al segundo jugador.');
  await guest.getByRole('button',{name:'Unirme a la sala de Anfitrión'}).click();
  await guest.getByRole('button',{name:/Barricada/}).click();
  await guest.locator('#board').press('Enter');
  await expect(host.locator('#players strong').nth(1)).toHaveText('90 monedas');
  await expect(guest.locator('#players strong').nth(1)).toHaveText('90 monedas');
  await host.getByRole('button',{name:'Iniciar oleada'}).click();
  await expect(guest.locator('#phase')).toHaveText('Combate');
  await host.getByRole('button',{name:'Pausa'}).click();
  await expect(guest.locator('#phase')).toHaveText('En pausa');
  await host.close();
  await guest.close();
});

test('Ruta de Carga spends battery and can reset on mobile',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/juegos/ruta-de-carga/');
  await page.locator('#board').press('ArrowRight');
  await expect(page.locator('#status')).toHaveText('Batería 8 · 1 pasos');
  await page.locator('#reset').click();
  await expect(page.locator('#status')).toHaveText('Batería 9 · 0 pasos');
});

test('Pulso Orbital completes eight attempts and keeps a device record',async({page})=>{
  await page.goto('/juegos/pulso-orbital/');
  await page.locator('#new').click();
  for(let i=0;i<8;i++) await page.locator('#fire').click();
  await expect(page.locator('#status')).toContainText('Fin de la ronda');
  await expect(page.locator('#record')).toContainText('/8');
  await expect(page.locator('#new')).toBeEnabled();
});

test('Umbral de Sal supports touch-sized controls, keyboard turns and automatic save',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/juegos/umbral-de-sal/');
  await expect(page.locator('#board button')).toHaveCount(81);
  await expect(page.locator('#floor')).toHaveText('1/5');
  await page.locator('#board').press('ArrowRight');
  await expect(page.locator('#board button[data-kind=player]')).toHaveAttribute('aria-label','Tú · fila 5, columna 6');
  await page.getByRole('button',{name:/Pulso/}).click();
  await expect(page.locator('#charge')).toHaveText('2/4');
  await page.reload();
  await expect(page.locator('#charge')).toHaveText('2/4');
  await expect(page.locator('#board button[data-kind=player]')).toHaveAttribute('aria-label','Tú · fila 5, columna 6');
  await page.locator('#difficulty').selectOption('hard');
  await page.getByRole('button',{name:'Nueva expedición'}).click();
  await expect(page.locator('#health')).toHaveText('10/10');
  await expect(page.locator('#upgrades')).toBeHidden();
});
