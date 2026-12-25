'use client';
import {useEffect,useState} from 'react';
import './tv.css';
const channels={youtube:'https://www.youtube.com/@shamigameplays9',tiktok:'https://www.tiktok.com/@shamigameplays'};
function videoLinks(video) {
 if (video.platform === 'youtube') {
  return {
   embed: 'https://www.youtube-nocookie.com/embed/' + video.video_id + '?playsinline=1&rel=0&autoplay=1',
   original: 'https://www.youtube.com/watch?v=' + video.video_id,
  };
 }
 return {
  embed: 'https://www.tiktok.com/player/v1/' + video.video_id + '?autoplay=1',
  original: channels.tiktok + '/video/' + video.video_id,
 };
}

export default function NexoTV(){
 const [videos,setVideos]=useState([]),[status,setStatus]=useState('loading'),[filter,setFilter]=useState('all'),[selected,setSelected]=useState(null),[vertical,setVertical]=useState(false);
 const [queueOpen,setQueueOpen]=useState(false);
 useEffect(()=>{
  const desktop=window.matchMedia('(min-width: 761px)');
  const update=()=>setQueueOpen(desktop.matches);
  update();
  desktop.addEventListener('change',update);
  return ()=>desktop.removeEventListener('change',update);
 },[]);
 const [attempt,setAttempt]=useState(0),[playing,setPlaying]=useState(null);
 useEffect(()=>{
  const controller=new AbortController();
  fetch('/api/tv/videos',{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(8000)])})
   .then(response=>{
    if(!response.ok) throw new Error('Catalog unavailable');
    return response.json();
   })
   .then(catalog=>{
    if(!Array.isArray(catalog)) throw new Error('Invalid catalog');
    setVideos(catalog.filter(video=>video && typeof video.title==='string' &&
     (video.platform==='youtube'?/^[A-Za-z0-9_-]{11}$/.test(video.video_id):
      video.platform==='tiktok' && /^\d{10,25}$/.test(video.video_id))));
    setStatus('ready');
   })
   .catch(()=>{if(!controller.signal.aborted) setStatus('error')});
  return ()=>controller.abort();
 },[attempt]);
 const list=videos.filter(v=>filter==='all'||v.platform===filter);
 const current=list.find(v=>v.slug===selected)||list[0];
 const index=list.indexOf(current);
 const choose=slug=>{setPlaying(null);setSelected(slug)};
 const move=n=>{if(list.length) choose(list[(index+n+list.length)%list.length].slug)};
 const links=current && videoLinks(current);
 return <main className="ntv"><header className="ntv-header"><a href="/">NexoDistrito</a><nav><a href="https://games.nexodistrito.lat/">Juegos</a><a href="https://anime.nexodistrito.lat/">Anime</a><a href="https://news.nexodistrito.lat/">Noticias</a><a href="/cuenta/">Mi cuenta</a></nav></header><div className="ntv-shell"><div className="ntv-intro"><h1>Nexo<span>TV</span></h1><p>Gaming, shorts y entretenimiento · ShamiGameplays</p></div><div className="ntv-filters">{[['all','Para ti'],['youtube','YouTube'],['tiktok','TikTok']].map(([k,t])=><button key={k} aria-pressed={filter===k} onClick={()=>{setFilter(k);choose(null)}}>{t}</button>)}</div><div className="ntv-grid"><section className="ntv-stage"><div className={'ntv-screen'+(vertical?' ntv-vertical':'')}>{links?(playing===current.slug
 ?<iframe key={links.embed} src={links.embed} title={current.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen/>
 :<div className="ntv-empty"><button onClick={()=>setPlaying(current.slug)}>Reproducir en {current.platform==='youtube'?'YouTube':'TikTok'}</button></div>):<div className="ntv-empty"><h2>{status==='loading'?'Cargando publicaciones…':status==='error'?'Catálogo temporalmente no disponible':'Próximamente nuevos videos'}</h2>{status==='error'&&<button onClick={()=>{setStatus('loading');setAttempt(attempt+1)}}>Reintentar</button>}<p>Explora las publicaciones originales en nuestros canales.</p><a href={channels.youtube}>YouTube</a> · <a href={channels.tiktok}>TikTok</a></div>}</div>{current&&<><h2>{current.title}</h2><a href={links.original} target="_blank" rel="noopener noreferrer">Abrir video original</a></>}<div className="ntv-controls"><button disabled={list.length<2} onClick={()=>move(-1)}>Anterior</button><button disabled={list.length<2} onClick={()=>move(1)}>Siguiente</button><button disabled={!current} aria-pressed={vertical} onClick={()=>setVertical(!vertical)}>{vertical?'Horizontal':'Vertical'}</button></div></section><details className="ntv-queue" open={queueOpen} onToggle={event=>setQueueOpen(event.currentTarget.open)}><summary>A continuación</summary><div className="ntv-queue-content">{list.map(v=><button key={v.slug} aria-pressed={current?.slug===v.slug} onClick={()=>choose(v.slug)}><strong>{v.title}</strong><small>{v.platform==='youtube'?'YouTube':'TikTok'}{v.featured?' · Destacado':''}</small></button>)}{!list.length&&<p>No hay publicaciones disponibles.</p>}<a href={channels.youtube}>Seguir en YouTube</a><a href={channels.tiktok}>Seguir en TikTok</a></div></details></div></div></main>
}
