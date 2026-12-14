import { showPilot, pilotSkins } from '../pilot.mjs';
import { showAvatar } from '../avatars.mjs';

const $=id=>document.getElementById(id);
const products=$('store-products'), status=$('store-status');
const filters={all:'Todo',pilot:'Trajes del piloto',avatar:'Avatares',theme:'Temas',skin:'Skins',casual:'Mejoras casuales',badge:'Insignias',benefit:'Beneficios',owned:'Mi colección'};
const previews={
  'avatar-orbit':'◉','avatar-comet':'☄','theme-aurora':'✦','theme-violet':'◈',
  'skin-chess-ember':'♜','click-practice':'20″','sudoku-hint':'▦','adfree-display':'◇',
};
const pilotId=item=>item.slug.startsWith('pilot-') ? item.slug.slice(6) : '';
const isPilot=item=>Object.hasOwn(pilotSkins,pilotId(item));
const catalogKind=item=>isPilot(item)?'pilot':item.slug==='skin-chess-ember'?'skin':item.slug==='adfree-display'?'benefit':item.kind;
let catalog=[], owned=new Set(), profile, client, busy=false, filter=new URLSearchParams(location.search).get('categoria') || 'all', balance='0';

function node(tag,text,cls){
  const element=document.createElement(tag);
  if(text)element.textContent=text;
  if(cls)element.className=cls;
  return element;
}
function storeTheme(theme){
  if(!theme)return;
  try { localStorage.setItem('nexus-theme',JSON.stringify(theme)); } catch {}
}
async function refreshAccount(){
  const [wallet,purchases,account]=await Promise.all([
    client.api('/me/wallet'),client.api('/me/purchases'),client.api('/me'),
  ]);
  balance=wallet.balance;
  owned=new Set(purchases.map(item=>item.item_slug));
  profile=account;
  $('store-balance').textContent=balance+' NC';
  $('defaults').hidden=false;
}
function effect(item){
  if(isPilot(item))return ['/me/pilot',{skin:pilotId(item)},profile?.pilot_skin===pilotId(item)];
  if(item.kind==='avatar')return ['/me/avatar',{avatar:item.slug.slice('avatar-'.length)},profile?.avatar===item.slug.slice('avatar-'.length)];
  if(item.slug==='skin-chess-ember')return ['/me/appearance',{chessSkin:'ember'},profile?.chess_skin==='ember'];
  if(item.slug==='theme-violet'||item.slug==='theme-aurora'){
    const theme=item.slug.slice('theme-'.length);
    return ['/me/appearance',{theme},profile?.portal_theme===theme];
  }
}
async function perform(operation){
  if(busy)return;
  busy=true;
  render();
  try { await operation(); }
  catch(error){status.textContent=error.message || 'No se pudo completar la solicitud.';}
  finally {busy=false;render();}
}
function card(item){
  const card=node('article',null,'store-card');
  const preview=node('div',previews[item.slug]||'◈','store-preview');
  if (isPilot(item)) {
    showPilot(preview,pilotId(item));
  } else if (item.kind === 'avatar') {
    const portrait = document.createElement('img');
    showAvatar(portrait, item.slug.slice('avatar-'.length), 128);
    preview.replaceChildren(portrait);
  }
  if (item.slug==='skin-chess-ember') {
    const board=node('div',null,'store-chess-preview');
    for(const piece of ['wn','wq','bk','br']){
      const square=node('span');
      const image=document.createElement('img');
      image.src='/chess-pro/art/'+piece+'.png';
      image.alt='';
      image.width=image.height=48;
      square.append(image);
      board.append(square);
    }
    preview.replaceChildren(board);
  }
  preview.dataset.item=item.slug;
  preview.setAttribute('aria-hidden','true');
  const copy=node('div',null,'store-copy');
  const price=node('small',filters[catalogKind(item)]||'Coleccionable');
  const title=node('h2',item.title), description=node('p',item.description);
  const actions=node('div',null,'store-action');
  const acquired=owned.has(item.slug);
  const button=node('button');
  button.type='button';
  if(acquired){
    const settings=effect(item);
    if(settings){
      button.textContent=settings[2]?'Equipado':'Equipar';
      button.disabled=busy||settings[2];
      button.onclick=()=>perform(async()=>{
        await client.api(settings[0],{method:'PUT',body:settings[1]});
        storeTheme(settings[1].theme);
        await refreshAccount();
        status.textContent=item.title+' equipado.';
      });
      actions.append(button);
    }else{
      actions.append(node('strong',item.slug==='adfree-display'?'Activo':'En tu colección'));
      const url={'sudoku-hint':'/juegos/sudoku/','click-practice':'/juegos/click-sprint/'}[item.slug];
      if(url){const jump=node('a','Ir al juego');jump.href=url;actions.append(jump);}
    }
  }else if(!profile){
    const signIn=node('a','Inicia sesión · '+item.price+' NC');
    signIn.href='/cuenta/?store=1';actions.append(signIn);
  }else{
    button.textContent=Number(balance)<item.price?'Saldo insuficiente · '+item.price+' NC':'Comprar · '+item.price+' NC';
    button.disabled=busy||Number(balance)<item.price;
    button.onclick=()=>{
      if(!window.confirm('Comprar '+item.title+' por '+item.price+' NC. ¿Confirmas?'))return;
      void perform(async()=>{
        await client.api('/shop/'+item.slug+'/purchase',{method:'POST'});
        await refreshAccount();
        status.textContent=item.title+' agregado a tu colección. Saldo: '+balance+' NC.';
      });
    };
    actions.append(button);
    if(Number(balance)<item.price){
      const missions=node('a','Te faltan '+(item.price-Number(balance))+' NC · Ver misiones');
      missions.href='/desafio/';
      actions.append(missions);
    }
  }
  copy.append(price,title,description,actions);
  card.append(preview,copy);
  return card;
}
function render(){
  $('store-pilot-name').textContent=showPilot($('store-pilot'),profile?.pilot_skin);
  $('pilot-default').hidden=!profile?.pilot_skin || profile.pilot_skin==='cadete';
  $('pilot-default').disabled=busy;
  const available=catalog.filter(item=>item.available!==false||owned.has(item.slug));
  const categories=new Set(available.map(catalogKind));
  const supported=['all',...categories,...(profile?['owned']:[])];
  if(!supported.includes(filter))filter='all';
  for(const button of $('store-filters').children){
    button.hidden=!supported.includes(button.dataset.filter);
    button.setAttribute('aria-pressed',String(button.dataset.filter===filter));
  }
  $('defaults').disabled=busy;
  const visible=available.filter(item=>filter==='all'||(filter==='owned'?owned.has(item.slug):catalogKind(item)===filter));
  products.replaceChildren(...visible.map(card));
  if(!visible.length)products.append(node('p',filter==='owned'?'Tu colección está vacía.':'No hay artículos disponibles.'));
}
for(const [key,title] of Object.entries(filters)){
  const tab=node('button',title);tab.type='button';tab.dataset.filter=key;
  tab.onclick=()=>{filter=key;render();};
  $('store-filters').append(tab);
}
$('pilot-default').onclick=()=>perform(async()=>{
  await client.api('/me/pilot',{method:'PUT',body:{skin:'cadete'}});
  await refreshAccount();
  status.textContent='Traje Cadete equipado.';
});
$('defaults').onclick=()=>perform(async()=>{
  await client.api('/me/appearance',{method:'PUT',body:{theme:'dark',chessSkin:'classic',avatar:'nova'}});
  storeTheme('dark');
  await refreshAccount();
  status.textContent='Aspecto original restaurado.';
});
try{
  const response=await fetch('/api/shop',{signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw new Error();
  catalog=await response.json();
  status.textContent='';
  render();
  try {
    client=await import('/nexus-auth.mjs');
    if(await client.session()){await refreshAccount();render();}
  } catch {status.textContent='No pudimos cargar tu saldo. Recarga antes de comprar.';}
}catch{
  status.textContent='No pudimos cargar la tienda. Inténtalo de nuevo al recargar.';
}
