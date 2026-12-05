const $=id=>document.getElementById(id);

export function onlineChess(onState,{
  game='chess-pro', page='/chess-pro/', colors=['blancas','negras'],
}={}){
  const endpoint=game==='chess-pro'?'/chess/rooms':'/multiplayer/'+game+'/rooms';
  let room,revision=0,timer,busy=false,lastVersion=-1;
  const message=$('room-message'),link=$('room-link'),login=$('room-login');
  function showError(error){
    login.hidden=!(error.status===401||error.code==='sign_in');
    const account = new URL('/cuenta/', location.origin);
    const code = $('invite-code').value.trim();
    account.searchParams.set('chess', code || 'online');
    if(game!=='chess-pro')account.searchParams.set('game',game);
    login.href = account.href;
    message.textContent=error.message;
  }
  async function getApi(){
    const {api,session}=await import('/nexus-auth.mjs');
    if(!await session())throw Object.assign(new Error('Inicia sesión para jugar en línea.'),{code:'sign_in'});
    return api;
  }
  function accept(state){
    if(state.version<lastVersion)return;
    lastVersion=state.version;
    message.textContent='Juegas con '+colors[state.side==='w'?0:1]+'.';
    onState(state);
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
    },3000);
  }
  function leave(){
    revision++;
    clearTimeout(timer);
    room=undefined;
    lastVersion=-1;
    busy=false;
    message.textContent='';
    link.hidden=true;
    login.hidden=true;
    $('create-room').disabled=false;
    $('join-room').querySelector('button').disabled=false;
  }
  let api;
  async function connect(path){
    if(busy||room)return;
    busy=true;
    const generation=revision;
    const controls=[$('create-room'),$('join-room').querySelector('button')];
    for(const button of controls)button.disabled=true;
    message.textContent='Conectando…';
    try{
      const client=await getApi();
      if(generation!==revision)return;
      const state=await client(path,{method:'POST'});
      if(generation!==revision)return;
      room=state.id;
      api=client;
      const invitation=new URL(page,location.origin);
      invitation.searchParams.set('room',room);
      link.href=invitation.href;
      link.textContent='Enlace de invitación · '+room;
      link.hidden=false;
      $('invite-code').value=room;
      accept(state);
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
  $('create-room').onclick=()=>connect(endpoint);
  $('join-room').onsubmit=event=>{
    event.preventDefault();
    void connect(endpoint+'/'+encodeURIComponent($('invite-code').value.trim())+'/join');
  };
  return {leave,get busy(){return busy},async move(move,version){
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
