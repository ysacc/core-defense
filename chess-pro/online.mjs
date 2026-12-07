const $=id=>document.getElementById(id);

export function onlineChess(onState,{
  game='chess-pro', page='/chess-pro/', colors=['blancas','negras'], pollDelay=3000, describe,
}={}){
  const endpoint=game==='chess-pro'?'/chess/rooms':'/multiplayer/'+game+'/rooms';
  let room,revision=0,timer,lobbyTimer,busy=false,lastVersion=-1,pendingInvite,lobbyRequest=false;
  const message=$('room-message'),link=$('room-link'),login=$('room-login');
  const createPublic=$('create-public'), createPrivate=$('create-room');
  const roomList=$('room-list'), lobbyStatus=$('lobby-status'), active=$('room-active'), copy=$('copy-invite');
  const controls=[createPublic,createPrivate,$('join-room').querySelector('button')];
  const listControl=$('refresh-rooms');
  function showError(error){
    login.hidden=!(error.status===401||error.code==='sign_in');
    const account = new URL('/cuenta/', location.origin);
    const code = pendingInvite || $('invite-code').value.trim();
    account.searchParams.set('chess', code || 'online');
    if(game!=='chess-pro')account.searchParams.set('game',game);
    login.href = account.href;
    message.textContent=error instanceof TypeError || error instanceof SyntaxError
      ? 'No pudimos abrir la sala. Intenta de nuevo.'
      : error.message;
  }
  async function getApi(){
    const {api,session}=await import('/nexus-auth.mjs');
    if(!await session())throw Object.assign(new Error('Inicia sesión para jugar en línea.'),{code:'sign_in'});
    return api;
  }
  function accept(state){
    if(!state || typeof state.id!=='string' || (room&&state.id!==room) ||
        (state.game&&state.game!==game) || !Array.isArray(state.board) ||
        !Number.isInteger(state.version) || (game==='ajedrez-clasico'&&!Array.isArray(state.moves)))
      throw new Error('La sala no coincide con este juego o no se pudo sincronizar. Actualiza la página e inténtalo de nuevo.');
    if(state.version<lastVersion)return;
    onState(state);
    lastVersion=state.version;
    message.textContent=describe?.(state) ?? ('Juegas con '+colors[state.side==='w'?0:1]+'.');
  }
  function poll(api, generation){
    timer=setTimeout(async()=>{
      if(generation!==revision)return;
      try{
        if(!document.hidden){
          const state=await api(endpoint+'/'+room);
          if(generation===revision)accept(state);
        }
      }catch(error){
        if(generation!==revision)return;
        showError(error);
        if(error.status===401||error.status===404)return;
      }
      if(generation===revision)poll(api,generation);
    },pollDelay);
  }
  async function refreshLobby(){
    if(lobbyRequest||room)return;
    lobbyRequest=true;
    const generation=revision;
    listControl.disabled=true;
    if(!roomList.children.length)lobbyStatus.textContent='Cargando salas…';
    try{
      const response=await fetch('/api'+endpoint,{cache:'no-store',signal:AbortSignal.timeout(6000)});
      if(!response.ok)throw new Error();
      const rooms=await response.json();
      if(generation!==revision||room)return;
      if(!Array.isArray(rooms))throw new Error();
      // A background refresh should not replace the button a keyboard player is using.
      if(roomList.contains(document.activeElement))return;
      roomList.replaceChildren(...rooms.map(item=>{
        const row=document.createElement('li'),host=document.createElement('span'),join=document.createElement('button');
        host.textContent=(item.host || 'Jugador Nexus')+' · 1 de 2';
        join.type='button';join.textContent='Unirme';
        join.setAttribute('aria-label','Unirme a la sala de '+(item.host||'Jugador Nexus'));
        join.onclick=()=>void connect(endpoint+'/'+encodeURIComponent(item.id)+'/join',item.id);
        row.append(host,join);
        return row;
      }));
      lobbyStatus.textContent=rooms.length?'':'No hay salas públicas esperando. Puedes crear una.';
    }catch{
      if(generation===revision)lobbyStatus.textContent='No pudimos cargar las salas. Intenta de nuevo.';
    }finally{
      if(generation===revision){lobbyRequest=false;listControl.disabled=false}
    }
  }
  function open(){
    void refreshLobby();
    clearInterval(lobbyTimer);
    lobbyTimer=setInterval(()=>{if(!document.hidden)void refreshLobby()},12000);
  }
  function leave(){
    revision++;
    clearTimeout(timer);
    clearInterval(lobbyTimer);
    room=undefined;
    pendingInvite=undefined;
    lobbyRequest=false;
    lastVersion=-1;
    busy=false;
    message.textContent='';
    link.hidden=true;
    copy.hidden=true;
    active.hidden=true;
    $('lobby').hidden=false;
    roomList.replaceChildren();
    lobbyStatus.textContent='';
    listControl.disabled=false;
    login.hidden=true;
    for(const button of controls)button.disabled=false;
  }
  let api;
  async function connect(path,inviteCode){
    if(busy||room)return;
    busy=true;
    const generation=revision;
    pendingInvite=inviteCode;
    for(const button of controls)button.disabled=true;
    message.textContent='Conectando…';
    try{
      const client=await getApi();
      if(generation!==revision)return;
      const state=await client(path,{method:'POST'});
      if(generation!==revision)return;
      accept(state);
      room=state.id;
      api=client;
      $('lobby').hidden=true;
      active.hidden=false;
      login.hidden=true;
      clearInterval(lobbyTimer);
      if(!state.public){
        const invitation=new URL(state.invite?'/r/'+state.invite:page,location.origin);
        if(!state.invite)invitation.searchParams.set('room',room);
        link.href=invitation.href;
        link.hidden=false;
        copy.hidden=false;
        $('invite-code').value=state.invite||room;
        pendingInvite=$('invite-code').value;
      }
      poll(api,generation);
    }catch(error){
      if(generation===revision)showError(error);
    }finally{
      if(generation===revision){
        busy=false;
        if(!room)for(const button of controls)button.disabled=false;
      }
    }
  }
  createPrivate.onclick=()=>connect(endpoint);
  createPublic.onclick=()=>connect(endpoint+'/public');
  listControl.onclick=()=>refreshLobby();
  $('leave-room').onclick=()=>($('play-mode')??$('tic-mode')??$('grid-mode')).dispatchEvent(new Event('change'));
  copy.onclick=async()=>{
    try{
      await navigator.clipboard.writeText(link.href);
      message.textContent='Invitación copiada.';
    }catch{
      message.textContent='Abre el enlace y cópialo desde la barra de direcciones.';
    }
  };
  $('join-room').onsubmit=event=>{
    event.preventDefault();
    const code=$('invite-code').value.trim();
    if(/^[A-Za-z0-9_-]{12}$/.test(code))void connect(endpoint+'/invite/'+encodeURIComponent(code),code);
    else if(/^[a-fA-F0-9-]{36}$/.test(code))void connect(endpoint+'/'+encodeURIComponent(code)+'/join',code);
    else message.textContent='Revisa el código de invitación.';
  };
  async function exchange(suffix, method, body){
    if(!room)return null;
    const generation=revision;
    try {
      const state=await api(endpoint+'/'+room+'/'+suffix,{method,body});
      if(generation!==revision)return null;
      accept(state);
      return state;
    } catch (error) {
      if(generation===revision)showError(error);
      return null;
    }
  }
  return {open,leave,exchange,get busy(){return busy},async move(move,version){
    if(!room||busy)return;
    busy=true;
    const generation=revision;
    try{
      const state=await api(endpoint+'/'+room+'/move',{method:'PUT',body:{move,version}});
      if(generation===revision)accept(state);
    }catch(error){if(generation===revision)showError(error)}
    finally{if(generation===revision)busy=false}
  }};
}
