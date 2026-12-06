export function createRanking(output, limit = 50) {
  let controller;
  return async function load(game) {
    controller?.abort();
    if(!game){
      output.setAttribute('aria-busy','false');
      output.textContent='Todavía no hay juegos publicados.';
      return;
    }
    controller = new AbortController();
    const current = controller;
    output.setAttribute('aria-busy','true');
    output.textContent = 'Cargando ranking…';
    try {
      const response = await fetch('/api/games/'+encodeURIComponent(game)+'/scores',{
        signal:AbortSignal.any([current.signal,AbortSignal.timeout(5000)]),
      });
      if(!response.ok)throw new Error();
      const entries = await response.json();
      if(current.signal.aborted)return;
      if(!Array.isArray(entries))throw new Error();
      if(!entries.length){
        output.textContent='Aún no hay puntuaciones verificadas.';
        return;
      }
      const list=document.createElement('ol');
      list.className='ranking-list';
      for(const entry of entries.slice(0,limit)){
        const row=document.createElement('li'), player=document.createElement('span'), score=document.createElement('strong');
        player.textContent=entry.display_name || 'Jugador Nexus';
        score.textContent=new Intl.NumberFormat('es').format(BigInt(entry.score));
        row.append(player,score);
        list.append(row);
      }
      output.replaceChildren(list);
    } catch {
      if(!current.signal.aborted)output.textContent='Ranking no disponible. Inténtalo de nuevo.';
    } finally {
      if(!current.signal.aborted)output.setAttribute('aria-busy','false');
    }
  };
}
