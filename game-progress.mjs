import { readBoard, validBoard, writeBoard } from './save-2048.mjs';

const idleKey='nexus-idle-progress-v1';
const positive=value=>Number.isSafeInteger(value)&&value>0;
const read=(key,fallback=null)=>{
  try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
};
const write=(key,value)=>{
  try{
    if(value===null)localStorage.removeItem(key);
    else localStorage.setItem(key,JSON.stringify(value));
  }catch{}
};
const fingerprint=value=>JSON.stringify(value,(_key,item)=>{
  if(item&&typeof item==='object'&&!Array.isArray(item))return Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]]));
  return item;
});
function validIdle(value){
  return value&&Array.isArray(value.owned)&&value.owned.length===5&&
    value.owned.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=200)&&
    [value.cash,value.earned,value.last].every(n=>Number.isFinite(n)&&n>=0);
}
function preferBoard(local,remote){
  if(!validBoard(remote))return local;
  if(!validBoard(local))return remote;
  if(local.savedAt||remote.savedAt)return (local.savedAt||0)>=(remote.savedAt||0)?local:remote;
  return local.score>remote.score?local:remote;
}

export function gameProgress({slug,key,showRecord}){
  const low=slug==='sudoku'||slug==='memoria';
  const path='/me/progress/'+slug;
  const ownerKey='nexus-progress-owner-'+slug;
  const cacheKey=id=>'nexus-progress:'+id+':'+slug;
  let api, remote, loaded=false, saving=false, lastSubmit=0, lastAttempt=0, retryAfter=0, highest=0;
  const best=(a,b)=>positive(a)&&positive(b)?(low?Math.min(a,b):Math.max(a,b)):positive(a)?a:positive(b)?b:0;

  function capture(){
    const state={};
    const record=key?Number(read(key)):0;
    if(positive(record))state.record=record;
    if(slug==='2048'){
      const board=readBoard();
      if(validBoard(board))state.board2048=board;
    }
    if(slug==='idle-business'){
      const idle=read(idleKey);
      if(validIdle(idle))state.idle=idle;
    }
    return state;
  }
  function switchAccount(id){
    const owner=read(ownerKey);
    if(owner===id)return false;
    write(ownerKey,id);
    if(!owner)return false;
    write(cacheKey(owner),capture());
    const next=read(cacheKey(id),{});
    write(key,positive(next.record)?next.record:null);
    if(slug==='2048'){
      if(validBoard(next.board2048))writeBoard(next.board2048);
      else write('nexus-2048-board-v1',null);
    }
    if(slug==='idle-business')write(idleKey,validIdle(next.idle)?next.idle:null);
    location.reload();
    return true;
  }
  async function pull(){
    try{remote=await api(path);}
    catch(error){if(error.status!==404)throw error;remote=null;}
    loaded=true;
  }
  function merge(local,server){
    const merged={...server,...local};
    highest=best(highest,best(local.record,server.record));
    if(highest)merged.record=highest;
    if(slug==='2048'){
      const board=preferBoard(local.board2048,server.board2048);
      if(board)merged.board2048=board;
    }
    if(slug==='idle-business'&&validIdle(server.idle)&&
      (!validIdle(local.idle)||((local.idle.cash===0&&local.idle.earned===0&&!local.idle.resetAt)||local.idle.last<server.idle.last))){
      merged.idle=server.idle;
    }
    if(highest!==local.record&&highest&&key)write(key,highest);
    let restored=false;
    if(merged.board2048&&fingerprint(merged.board2048)!==fingerprint(local.board2048))
      restored=writeBoard(merged.board2048);
    if(merged.idle&&fingerprint(merged.idle)!==fingerprint(local.idle)){
      write(idleKey,merged.idle);
      restored=true;
    }
    if(restored)document.dispatchEvent(new Event('nexus-progress-restored'));
    showRecord(highest);
    return merged;
  }
  function display(){
    showRecord(best(highest,capture().record));
  }
  async function sync(force=false){
    if(!key)return;
    const context=read(ownerKey);
    display();
    if(!api||!navigator.onLine||saving||Date.now()<retryAfter||(!force&&Date.now()-lastAttempt<8000))return;
    saving=true;
    lastAttempt=Date.now();
    try {
      if(!loaded)await pull();
      const state=merge(capture(),remote?.state??{});
      if(context)write(cacheKey(context),state);
      if(Object.keys(state).length&&fingerprint(state)!==fingerprint(remote?.state??{})){
        remote=await api(path,{method:'PUT',body:{state,version:remote?.version??0}});
      }
      if(positive(state.record)&&!low&&slug!=='idle-business'&&state.record>lastSubmit){
        await api('/games/'+slug+'/scores',{method:'POST',body:{score:state.record,bestOnly:true}});
        lastSubmit=state.record;
      }
    }catch(error){
      if(error?.status===409)loaded=false;
      if(error?.status===429)retryAfter=Date.now()+60000;
    }finally{saving=false;}
  }
  function connect(client,user){
    if(!key||switchAccount(user.id))return;
    api=client;
    void sync(true);
  }
  function refresh(){loaded=false;void sync(true)}
  if(key){
    display();
    setInterval(()=>{if(!document.hidden)void sync()},2000);
    window.addEventListener('online',refresh);
    window.addEventListener('storage',event=>{if(event.key===key)display()});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)void sync(true);else refresh();});
  }
  return {connect,sync,display};
}
