import { api, session } from './auth-client.mjs';

const iconPaths = {
  overview:'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
  catalog:'M4 5h16v14H4zm4 4h8m-8 5h8',
  ads:'M3 5h18v14H3zm5 9 3-4 3 4m-5-1h4m4-3h2v4h-2',
  operations:'M12 3 3 7v5c0 5 5 8 9 9 4-1 9-4 9-9V7zm-3 9 2 2 4-4',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2c6 6 6 14 0 20-6-6-6-14 0-20Z',
};

function icon(name) {
  const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg'), path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('width','18');
  svg.setAttribute('height','18');
  svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',iconPaths[name]);
  path.setAttribute('fill','none');
  path.setAttribute('stroke','currentColor');
  path.setAttribute('stroke-width','1.65');
  path.setAttribute('stroke-linejoin','round');
  path.setAttribute('stroke-linecap','round');
  svg.append(path);
  return svg;
}

const $ = id => document.getElementById(id);
const sections = [
  { title:'Monetización', path:'/admin/monetization', summary:true },
  { title:'Ingresos y costos', path:'/admin/monetization-reports', key:'day', url:day=>'/admin/monetization-reports/'+day,
    fields:{day:['Fecha del reporte','date'],revenue_cents:['Ingresos estimados (USD)','money'],
      cost_cents:['Costos (USD)','money'],ad_impressions:['Impresiones de anuncios','number']},
    values:row=>({...row,day:row.day ?? new Date().toISOString().slice(0,10),
      revenue_cents:(row.revenue_cents ?? 0)/100,cost_cents:(row.cost_cents ?? 0)/100}) },
  { title:'Estadísticas', path:'/admin/statistics' },
  { title:'Juegos asociados · historial anterior (cuentas)', path:'/admin/partner-traffic' },
  { title:'NexoDistrito · cargas diarias (hora de Lima)', path:'/admin/district-traffic' },
  { title:'Vistas del catálogo con consentimiento', path:'/admin/catalog-traffic' },
  { title:'Retención D1/D7', path:'/admin/retention' },
  { title:'Juegos', path:'/admin/games', key:'slug', url:key=>'/admin/games/'+key,
    fields:{ slug:'Identificador',title:'Título',description:'Descripción',category:'Categoría',url:'Ruta /juegos/…/',published:['Publicado','checkbox'] } },
  { title:'Categorías', path:'/categories', key:'slug', url:key=>'/admin/categories/'+key,
    fields:{ slug:'Identificador',name:'Nombre' } },
  { title:'Jugadores', path:'/admin/players', key:'id', updateOnly:true, url:key=>'/admin/players/'+key+'/role',
    fields:{ id:'Perfil',admin:['Administrador','checkbox'] } },
  { title:'Puntuaciones', path:'/admin/scores/pending', key:'id', updateOnly:true, url:key=>'/admin/scores/'+key,
    fields:{ id:'Puntuación',verified:['Verificada','checkbox'] } },
  { title:'Tienda', path:'/admin/shop', key:'slug', url:key=>'/admin/shop/'+key,
    fields:{ slug:'Identificador',title:'Nombre',price:['Precio','number'],published:['Publicado','checkbox'] } },
  { title:'Recompensas', path:'/admin/rewards', key:'slug', url:key=>'/admin/rewards/'+key,
    fields:{ slug:'Identificador',game:'Juego (opcional)',credits:['Créditos','number'],dailyLimit:['Límite diario','number'],enabled:['Activa','checkbox'] },
    values:row=>({...row,game:row.game_slug,dailyLimit:row.daily_limit}) },
  { title:'Proveedores', path:'/admin/providers', key:'id', create:true, url:key=>'/admin/providers'+(key?'/'+key:''),
    fields:{ name:'Nombre',website:'Sitio HTTPS',approved:['Aprobado','checkbox'] } },
  { title:'Afiliados', path:'/admin/affiliates', key:'id', create:true, url:key=>'/admin/affiliates'+(key?'/'+key:''),
    fields:{ title:'Título',url:'URL HTTPS',published:['Publicado','checkbox'] } },
  { title:'Publicidad', path:'/admin/ads', key:'slug', updateOnly:true, url:key=>'/admin/ads/'+key,
    fields:{ slug:'Ubicación',provider:'Proveedor (opcional)',externalId:'ID del bloque (opcional)',enabled:['Activar ubicación','checkbox'] },
    values:row=>({...row,externalId:row.external_id}) },
  { title:'Transacciones', path:'/admin/wallet/transactions' },
  { title:'Señales de fraude', path:'/admin/fraud' },
  { title:'Errores', path:'/admin/errors' },
  { title:'Auditoría', path:'/admin/audit' },
  { title:'ShrinkMe', path:'/admin/shrinkme', shortener:true },
  { title:'Estado del ecosistema', path:'/ecosystem-admin/', overview:true },
  { title:'Reportes de Adsterra', path:'/admin/adsterra-report', adsterraReport:true },
  { title:'NexoTV · Videos', path:'/admin/tv/videos', key:'slug', url:key=>'/admin/tv/videos/'+key, fields:{slug:'Identificador',title:'Título',platform:'Plataforma (youtube o tiktok)',video_id:'ID del video',position:['Orden','number'],published:['Publicado','checkbox'],featured:['Destacado','checkbox']} },
];
const navigation = [
  {label:'Resumen', icon:'overview', sections:[21,0,2,4,5,6]},
  {label:'Catálogo y comunidad', icon:'catalog', sections:[7,8,9,10,11,12,23]},
  {label:'Publicidad e integraciones', icon:'ads', sections:[22,15,3,13,14,1,20]},
  {label:'Operación', icon:'operations', sections:[16,17,18,19]},
];
const robloxSection=sections.push({title:'Roblox · juegos y promociones',path:'/admin/roblox',key:'slug',updateOnly:true,url:key=>'/admin/roblox/'+key,
  fields:{slug:'Identificador',published:['Publicado','checkbox'],promoted:['Promocionar','checkbox'],position:['Orden de promoción','number']}})-1;
const robloxMetrics=sections.push({title:'Roblox · impresiones, clics y CTR (30 días)',path:'/admin/roblox-metrics'})-1;
navigation[1].sections.push(robloxSection);
navigation[2].sections.push(robloxMetrics);
const metrics = {
  active_7d:'Jugadores activos en 7 días',new_profiles_30d:'Perfiles inicializados en 30 días',
  starts_30d:'Sesiones iniciadas en 30 días',finishes_30d:'Sesiones finalizadas en 30 días',
  average_seconds_30d:'Duración media en segundos',returning_30d:'Jugadores en más de un día en 30 días',
  visitors_30d:'Navegadores con consentimiento en 30 días',conversions_30d:'Navegadores convertidos en 30 días',
  issued:'Créditos emitidos acumulados',spent:'Créditos utilizados acumulados',
};
let current = 0, loadGeneration = 0;

function element(tag,value) {
  const el=document.createElement(tag);
  if(value!==undefined)el.textContent=value;
  return el;
}
function updateForm(section, row = {}) {
  const form=$('editor');
  form.replaceChildren();
  form.hidden=!section.fields || (section.updateOnly && !row[section.key]);
  if(form.hidden)return;
  const values=section.values?.(row) ?? row;
  for(const [name,definition] of Object.entries(section.fields)){
    const [label,type]=Array.isArray(definition)?definition:[definition,'text'];
    const wrap=element('label',label), input=element('input');
    input.type=type==='money'?'number':type;input.name=name;
    if(type==='money' || type==='number'){input.min='0';input.step=type==='money'?'0.01':'1';}
    input.required=type!=='checkbox' && !label.includes('opcional');
    if(type==='checkbox')input.checked=Boolean(values[name]);
    else input.value=values[name] ?? '';
    if(name===section.key && row[name])input.readOnly=true;
    wrap.append(input);form.append(wrap);
  }
  const submit=element('button',row[section.key]?'Guardar cambios':'Crear');
  submit.type='submit';form.append(submit);
  form.onsubmit=async event=>{
    event.preventDefault();
    const payload={};
    for(const name of Object.keys(section.fields)){
      if(name===section.key)continue;
      const input=form.elements[name];
      if(input.type==='checkbox')payload[name]=input.checked;
      else if(input.type==='number')payload[name]=section.fields[name][1]==='money'?Math.round(input.valueAsNumber*100):input.valueAsNumber;
      else if(name==='game')payload[name]=input.value.trim() || null;
      else if(input.value.trim() || !['provider','externalId'].includes(name))payload[name]=input.value.trim();
    }
    const key=section.create?row[section.key]:form.elements[section.key].value.trim();
    const changesVisibility = row[section.key] && (payload.published !== undefined && payload.published !== row.published ||
      payload.enabled !== undefined && payload.enabled !== row.enabled);
    const changesRole = payload.admin !== undefined && payload.admin !== row.admin;
    if ((changesVisibility || changesRole) && !window.confirm('¿Guardar el cambio de ' + (row.title || key) + '?')) return;
    submit.disabled=true;
    try {
      await api(section.url(key),{method:section.create&&!key?'POST':'PUT',body:payload});
      await load(current,'Cambios guardados.');
    } catch(error){$('admin-status').textContent=error.message;submit.disabled=false;}
  };
}
const usd=new Intl.NumberFormat('es',{style:'currency',currency:'USD'});
const labels={
  slug:'Ubicación',provider:'Proveedor',
  district_views:'Cargas de la portada',
  page_views:'Visitas de página',frame_requests:'Solicitudes del iframe',load_clicks:'Clics Cargar juego',legacy_requests:'Solicitudes antiguas (cuentas)',legacy_frames:'Cargas antiguas (cuentas)',launch_requests:'Aperturas solicitadas', frames_loaded:'Marcos cargados', exits_before_load:'Cierres antes de cargar',day:'Fecha',revenue_cents:'Ingresos reportados (USD)',cost_cents:'Costos (USD)',
  ad_impressions:'Impresiones reportadas',title:'Juego',starts:'Partidas iniciadas',closes:'Cierres válidos',
  average_seconds:'Duración media (s)',external_id:'ID del bloque',enabled:'Activa'};
const chartSections = {
  '/admin/district-traffic': ['Cargas por día', 'district_views', 'day'],
  '/admin/catalog-traffic': ['Vistas por día', 'catalog_views', 'day'],
  '/admin/partner-traffic': ['Marcos cargados por juego', 'frames_loaded', 'game_slug'],
  '/admin/monetization-reports': ['Ingresos por día con reporte', 'revenue_cents', 'day', value=>usd.format(value/100)],
};

function barChart(title, rows, field, category, format = new Intl.NumberFormat('es').format) {
  const figure = element('figure');
  figure.className = 'admin-chart';
  const caption = element('figcaption',title);
  figure.append(caption);
  if (!rows.length) {
    figure.append(element('p','Todavía no hay datos para este gráfico.'));
    return figure;
  }
  const list = element('ol');
  const maximum = Math.max(1,...rows.map(row=>Number(row[field])));
  for (const row of rows) {
    const item = element('li');
    const value = Number(row[field]);
    const track = element('span');
    const fill = element('span');
    track.className = 'chart-track';
    track.setAttribute('aria-hidden','true');
    fill.style.width = (100 * value / maximum) + '%';
    track.append(fill);
    item.append(element('span',row[category]),track,element('strong',format(value)));
    list.append(item);
  }
  figure.append(list);
  return figure;
}

function renderShortener({configured,resources}) {
  const view=element('div');
  const fields=element('div');
  fields.className='shrinkme-fields';
  const edition=element('select');
  const resourceSelect=element('select');
  const detail=element('section');
  detail.className='shrinkme-resource';
  const addOption=(select,value,label)=>{
    const option=element('option',label);
    option.value=value;
    select.append(option);
  };
  const addField=(label,select)=>{
    const field=element('label',label);
    field.append(select);
    fields.append(field);
  };
  addOption(edition,'','Elige una edición');
  addOption(edition,'anime','Anime');
  addOption(edition,'manga','Manga');
  addOption(edition,'other','Otro recurso');
  addField('1. Edición',edition);
  addField('2. Recurso',resourceSelect);

  const importer=element('details');
  importer.className='shrinkme-import';
  importer.append(element('summary','Importar un enlace'));
  const form=element('form');
  const importFields=element('div');
  importFields.className='shrinkme-fields';
  const title=element('input');
  title.required=true;
  title.maxLength=150;
  const destination=element('input');
  destination.type='url';
  destination.required=true;
  destination.maxLength=2000;
  destination.placeholder='https://';
  const ownership=element('select');
  addOption(ownership,'own','Propio');
  addOption(ownership,'third-party','De terceros');
  for (const [caption,input] of [['Título del recurso',title],['URL de destino',destination],['Origen del recurso',ownership]]) {
    const label=element('label',caption);
    label.append(input);
    importFields.append(label);
  }
  const permission=element('label');
  const authorized=element('input');
  authorized.type='checkbox';
  permission.append(authorized,' Tengo autorización para monetizar este enlace.');
  permission.hidden=true;
  ownership.onchange=()=>{
    permission.hidden=ownership.value!=='third-party';
    authorized.required=!permission.hidden;
    authorized.checked=false;
  };
  const submit=element('button','Importar enlace');
  submit.type='submit';
  form.append(importFields,permission,submit);
  importer.append(form);
  form.onsubmit=async event=>{
    event.preventDefault();
    if(!edition.value || submit.disabled)return;
    submit.disabled=true;
    try {
      const resource=await api('/admin/shrinkme/resources',{method:'POST',body:{
        title:title.value,destination:destination.value,edition:edition.value,
        ownership:ownership.value,authorized:authorized.checked,
      }});
      const existing=resources.findIndex(item=>item.slug===resource.slug);
      if(existing===-1)resources.push(resource);
      else resources[existing]=resource;
      edition.value=resource.edition;
      updateResources();
      resourceSelect.value=resource.slug;
      showResource();
      form.reset();
      ownership.onchange();
      importer.open=false;
      if(view.isConnected)$('admin-status').textContent='Enlace importado. Ya puedes acortarlo o copiar el que estaba guardado.';
    } catch(error) {
      if(view.isConnected)$('admin-status').textContent=error.message;
    } finally {
      submit.disabled=false;
    }
  };

  function showLink(resource) {
    const label=element('label','Enlace corto');
    const input=element('input');
    input.type='url';
    input.value=resource.shortUrl;
    input.readOnly=true;
    input.onclick=()=>input.select();
    label.append(input);
    const copy=element('button','Copiar enlace');
    copy.type='button';
    copy.onclick=async()=>{
      try {
        await navigator.clipboard.writeText(resource.shortUrl);
        $('admin-status').textContent='Enlace copiado.';
      } catch {
        input.focus();
        input.select();
        $('admin-status').textContent='Enlace seleccionado para copiar.';
      }
    };
    detail.append(label,copy);
  }

  function showResource() {
    const resource=resources.find(item=>item.slug===resourceSelect.value);
    detail.replaceChildren();
    detail.hidden=!resource;
    if(!resource)return;
    const destination=element('a',resource.title);
    destination.href=resource.destination;
    detail.append(destination);
    if(resource.shortUrl){showLink(resource);return;}
    const button=element('button','Generar enlace');
    button.type='button';
    button.disabled=!configured;
    button.onclick=async()=>{
      button.disabled=true;
      $('admin-status').textContent='Generando enlace…';
      try {
        const {shortUrl}=await api('/admin/shrinkme/'+resource.slug,{method:'POST'});
        resource.shortUrl=shortUrl;
        if(view.isConnected && resourceSelect.value===resource.slug){
          showResource();
          $('admin-status').textContent='Enlace guardado.';
        }
      } catch(error) {
        if(view.isConnected && resourceSelect.value===resource.slug)$('admin-status').textContent=error.message;
        button.disabled=false;
      }
    };
    detail.append(button);
  }

  function updateResources() {
    resourceSelect.replaceChildren();
    resourceSelect.disabled=!edition.value;
    addOption(resourceSelect,'',edition.value?'Elige un recurso':'Elige primero Anime o Manga');
    importer.hidden=!edition.value;
    for(const resource of resources){
      if(resource.edition===edition.value)addOption(resourceSelect,resource.slug,resource.title);
    }
    showResource();
  }
  edition.onchange=updateResources;
  resourceSelect.onchange=showResource;
  view.append(element('p',configured ? 'Escoge un recurso para generar o copiar su enlace de ShrinkMe.'
    : 'La generación requiere configurar el token de ShrinkMe. Puedes copiar los enlaces guardados.'),fields,importer,detail);
  updateResources();
  return view;
}

function renderOverview({sites}) {
  const view=element('div'), top=element('div'), grid=element('div'), actions=element('div');
  view.className='site-overview';
  top.className='site-overview-top';
  grid.className='site-overview-grid';
  actions.className='site-overview-actions';
  const online=site=>site.status>=200 && site.status<400;
  top.append(element('strong',sites.filter(online).length+' de '+sites.length+' sitios responden'),
    element('p','Estado de las portadas públicas'));
  for(const site of sites){
    const card=element('article'), info=element('div'), link=element('a','Abrir sitio ↗');
    const status=element('span',online(site)?'En línea':site.status?'HTTP '+site.status:'Sin respuesta');
    card.className='site-overview-card';
    status.className=online(site)?'site-check site-check-ok':'site-check';
    info.append(element('h3',site.name),element('p',site.area));
    link.href=site.origin;
    link.target='_blank';
    link.rel='noopener noreferrer';
    link.setAttribute('aria-label','Abrir '+site.name+' en otra pestaña');
    card.append(icon('globe'),info,status,link);
    grid.append(card);
  }
  for(const index of [0,4,7,20]){
    const button=element('button',sections[index].title);
    button.type='button';
    button.onclick=()=>load(index);
    actions.append(button);
  }
  const metricsRegion=element('div');
  metricsRegion.id='ecosystem-metrics';
  view.append(top,grid,metricsRegion,actions);
  return view;
}

function renderOverviewMetrics(view,traffic,monetization) {
  if (monetization) {
    const metrics=element('dl'), totals=monetization.totals;
    metrics.className='metric-cards';
    for (const [label,value] of [
      ['Games · ingresos reportados',totals.reported_days ? usd.format(Number(totals.revenue_cents)/100) : 'Sin reportes'],
      ['Games · impresiones reportadas',totals.reported_days ? totals.ad_impressions : 'Sin reportes'],
      ['Games · vistas de catálogo',totals.catalog_views ?? 'Sin datos'],
    ]) {
      const card=element('div');
      card.append(element('dt',label),element('dd',value));
      metrics.append(card);
    }
    view.append(metrics);
  }
  if (traffic) view.append(barChart('Portada de NexoDistrito · cargas recientes',traffic.slice(0,7).reverse(),'district_views','day'));
}

function renderAdsterraReport(data) {
  if (!data.configured) return element('p','La API de Adsterra todavía no está configurada en el servidor.');
  if (data.error) return element('p',data.error === 'credentials'
    ? 'Adsterra rechazó la clave configurada.' : 'Adsterra no devolvió el reporte. Vuelve a intentarlo.');
  const view=element('div'), cards=element('dl');
  view.className='adsterra-report';
  cards.className='metric-cards';
  const {rows,from,to}=data;
  view.append(element('p','Últimos 30 días · '+from+' a '+to+' · Datos de Adsterra'));
  const count=new Intl.NumberFormat('es-PE').format;
  const money=new Intl.NumberFormat('es-PE',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:5}).format;
  const total=key=>rows.reduce((sum,row)=>sum+row[key],0);
  const impressions=total('impressions'), clicks=total('clicks'), revenue=total('revenue');
  const percentage=value=>new Intl.NumberFormat('es-PE',{style:'percent',maximumFractionDigits:2}).format(value);
  for (const [label,value] of [
    ['Ingresos',money(revenue)],['Impresiones',count(impressions)],['Clics',count(clicks)],
    ['CTR',impressions ? percentage(clicks/impressions) : '—'],
    ['CPM',impressions ? money(revenue*1000/impressions) : '—'],
  ]) {
    const card=element('div');
    card.append(element('dt',label),element('dd',value));
    cards.append(card);
  }
  const controls=element('div'), detail=element('div');
  controls.className='report-view-switch';
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','Vista del reporte');
  const chart=barChart('Impresiones diarias de Adsterra',[...rows].reverse(),'impressions','date',count);
  chart.classList.add('adsterra-daily-chart');
  chart.querySelectorAll('li').forEach(item=>{
    const track=item.querySelector('.chart-track span');
    track.style.height=track.style.width;
    track.style.removeProperty('width');
    item.title=item.firstElementChild.textContent+' · '+item.lastElementChild.textContent;
  });
  const columns=row=>({
    Impresiones:count(row.impressions), Clics:count(row.clicks),
    CTR:row.impressions ? percentage(row.clicks/row.impressions) : '—',
    CPM:row.impressions ? money(row.revenue*1000/row.impressions) : '—', Ingresos:money(row.revenue),
  });
  const ordered=items=>[...items].sort((a,b)=>b.impressions-a.impressions);
  const table=(items,format)=>!items ? element('p','Este desglose no está disponible. Vuelve a cargar el reporte.')
    : items.length ? renderRecords({},format(items),8) : element('p','Adsterra no reportó actividad para esta agrupación.');
  const views=[
    ['Gráfico',()=>rows.length ? chart : element('p','Adsterra no reportó actividad en este período.')],
    ['Datos diarios',()=>table(rows,items=>items.map(row=>({Fecha:row.date,...columns(row)})))],
    ['Sitios',()=>table(data.domains,items=>ordered(items).map(row=>({Sitio:row.site,...columns(row)})))],
    ['Bloques',()=>table(data.placements,items=>ordered(items).map(row=>({
      Sitio:row.site || '—', Bloque:row.name || 'Bloque '+row.placement, ID:row.placement,...columns(row),
    })))],
  ];
  views.forEach(([label,render],index)=>{
    const button=element('button',label);
    button.type='button';
    button.setAttribute('aria-pressed',String(index===0));
    button.onclick=()=>{
      for(const sibling of controls.children) sibling.setAttribute('aria-pressed',String(sibling===button));
      detail.replaceChildren(render());
    };
    controls.append(button);
  });
  detail.append(views[0][1]());
  view.append(cards,controls,detail);
  return view;
}

function renderDirectSelectionConfig(config) {
  const form=element('form'), enabled=element('input'), monetag=element('input'), adsterra=element('input'), cooldown=element('input'), summary=element('p'), status=element('p');
  form.className='direct-selection-config';
  form.append(element('h3','Publicidad al seleccionar contenido'),element('p','Configura juegos, anime, manga, WikiGames y noticias con consentimiento. Juegos, Anime y Manga pueden rotar los formatos oficiales Monetag OnClick y Adsterra Popunder, un proveedor por visita elegible. Noticias y WikiGames solo tienen código OnClick oficial de Monetag por ahora. La frecuencia real de cada Popunder la controla su proveedor. El intervalo de abajo controla únicamente los enlaces patrocinados.'));
  if(!config){form.append(element('p','No se pudo consultar la configuración. Reintenta desde Publicidad.'));return form;}
  enabled.type='checkbox';enabled.checked=config.enabled;
  for(const [input,value,min,max] of [[monetag,config.monetagWeight,0,100],[adsterra,config.adsterraWeight,0,100],[cooldown,config.cooldownMinutes,0,1440]]){
    input.type='number';input.value=String(value);input.min=String(min);input.max=String(max);input.step='1';input.required=true;
  }
  adsterra.readOnly=true;
  for(const [text,input] of [['Activar publicidad por selección',enabled],['Monetag (%)',monetag],['Adsterra (%)',adsterra],['Frecuencia de enlaces patrocinados (minutos)',cooldown]]){
    const label=element('label',text);label.append(input);form.append(label);
  }
  function preview(){
    const weight=Number(monetag.value);
    adsterra.value=Number.isInteger(weight)&&weight>=0&&weight<=100?String(100-weight):'';
    summary.textContent=(enabled.checked?'Activado':'Desactivado')+' · Monetag '+monetag.value+'% · Adsterra '+adsterra.value+'% · '+(Number(cooldown.value)===0?'Enlaces: cada selección válida': 'Enlaces: máximo una vez cada '+cooldown.value+' minutos por navegador y sitio');
  }
  preview();form.addEventListener('input',preview);
  status.setAttribute('role','status');
  const save=element('button','Guardar rotación y frecuencia');save.type='submit';
  form.append(summary,save,status);
  form.onsubmit=async event=>{
    event.preventDefault();if(!form.reportValidity())return;
    save.disabled=true;status.textContent='Guardando…';
    try{await api('/admin/direct-selection-config',{method:'PUT',body:{enabled:enabled.checked,monetagWeight:Number(monetag.value),adsterraWeight:Number(adsterra.value),cooldownMinutes:Number(cooldown.value)}});
      status.textContent='Configuración guardada. Se aplica en nuevas cargas de las páginas.';
    }catch(error){status.textContent=error.message;}finally{save.disabled=false;}
  };
  return form;
}

function renderAdPlacements(section,rows,delivery,directConfig) {
  const view=element('div');
  const current=rows.filter(row=>row.slug==='home-feed');
  const deliveryState=delivery?.placement;
  const formats=deliveryState?.provider==='adsterra' ? [
    deliveryState.units?.wide ? '468 × 60' : null,
    deliveryState.units?.compact ? '300 × 250' : null,
  ].filter(Boolean).join(' y ') : deliveryState ? 'AdSense adaptable' : '';
  view.append(renderDirectSelectionConfig(directConfig),element('h3','Arcade Nexus'),
    element('p','El catálogo y los espacios dentro de Games comparten la configuración home-feed.'));
  if (formats) view.append(element('p','Formatos disponibles con consentimiento: '+formats+'.'));
  view.append(renderRows(section,current.map(row=>({...row,
    enabled:row.enabled ? 'Activada' : 'Desactivada',
    external_id:row.external_id==='banner' && formats ? formats : row.external_id,
  })),current));
  const reserve=rows.filter(row=>row.slug!=='home-feed');
  if(reserve.length){
    const details=element('details');
    details.append(element('summary','Ubicaciones reservadas ('+reserve.length+')'),
      element('p','Estas ubicaciones no están conectadas a la entrega de anuncios.'),
      renderRows({},reserve.map(row=>({slug:row.slug,estado:'Sin asignación operativa'}))));
    view.append(details);
  }
  view.append(element('p','Los bloques de Anime y Manga se configuran en sus respectivos sitios.'));
  return view;
}

function renderGameTraffic(base,traffic) {
  const view=element('div');
  view.append(element('h3','Actividad por juego y proveedor · últimos 30 días'),
    element('p','Las visitas se cuentan para todos los navegadores que aceptan Analítica. Las cargas de un iframe no representan partidas reales. Las partidas propias requieren cuenta; las partidas reales de Playgama se consultan en su panel.'));
  if(traffic){
    const source=traffic.games??[];
    const metrics=element('dl');metrics.className='metric-cards';
    const partners=source.filter(row=>row.provider!=='nexo');
    const sum=(list,key)=>list.reduce((n,row)=>n+Number(row[key]??0),0);
    for(const [label,value] of [['Visitas a juegos propios',sum(source.filter(r=>r.provider==='nexo'),'page_views')],
      ['Visitas a juegos asociados',sum(partners,'page_views')],['Reproductores solicitados',sum(partners,'frame_requests')],['Reproductores cargados',sum(partners,'frames_loaded')],['Partidas propias con cuenta',sum(source,'starts')]]){
      const card=element('div');card.append(element('dt',label),element('dd',value));metrics.append(card);
    }
    const select=element('select'), filter=element('label','Proveedor '), table=element('div');
    const providers=['all',...new Set(['nexo','playgama','gamemonetize',...source.map(row=>row.provider)])];
    for(const provider of providers){
      const option=element('option',provider==='all'?'Todos':provider==='nexo'?'Propios (Nexo)':provider==='playgama'?'Playgama':provider==='gamemonetize'?'GameMonetize':provider);
      option.value=provider;select.append(option);
    }
    filter.append(select);
    function show(){
      const filtered=source.filter(row=>select.value==='all'||row.provider===select.value);
      table.replaceChildren(renderRecords({},filtered.map(row=>({title:row.title,provider:row.provider,page_views:row.page_views,frame_requests:row.frame_requests,
        frames_loaded:row.frames_loaded,load_clicks:row.load_clicks,starts:row.starts,closes:row.closes,legacy_requests:row.legacy_requests,legacy_frames:row.legacy_frames}))));
    }
    select.onchange=show;show();
    view.append(metrics,element('p',traffic.first_observed_at?'Nueva medición desde '+new Date(traffic.first_observed_at).toLocaleString('es-PE')+'. Los registros antiguos de asociados (solo cuentas) se muestran aparte; no se suman ni reconstruyen.':'Nueva medición instalada. Todavía no hay observaciones; no se han inventado datos históricos.'),filter,table);
  }else view.append(element('p','La consulta de visitas por juego no está disponible. Las estadísticas anteriores siguen debajo.'));
  const details=element('details');details.append(element('summary','Estadísticas anteriores de cuenta y partidas propias'),renderRecords({},base));
  view.append(details);
  return view;
}

function renderSection(section,data) {
  if (section.adsterraReport) return renderAdsterraReport(data);
  if (section.overview) return renderOverview(data);
  if (section.summary) return renderMonetization();
  const chart = chartSections[section.path];
  if (!chart) return renderRecords(section,data);
  const [title,field,category,format] = chart;
  const recent = data.slice(0,10);
  const view = element('div');
  const entries = category==='day' ? recent.reverse() : [...data].sort((a,b)=>b[field]-a[field]).slice(0,10);
  const details = element('details');
  details.append(element('summary','Consultar registros'),renderRecords(section,data));
  view.append(barChart(title,entries,field,category,format),details);
  return view;
}

function renderMonetization() {
  const view=element('div'), controls=element('div'), detail=element('div');
  controls.className='report-view-switch monetization-sources';
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','Fuentes de monetización');
  const sources=[
    ['Adsterra',async()=>renderAdsterraReport(await api('/admin/adsterra-report'))],
    ['Playgama',async()=>{
      const rows=(await api('/admin/partner-traffic')).filter(row=>row.provider==='playgama');
      const panel=element('div');
      panel.append(element('h3','Actividad histórica de Playgama'),
        element('p','Registros anteriores (solo cuentas). Consulta Estadísticas para visitas y reproductores de todos los navegadores con consentimiento. Las partidas reales e ingresos de Playgama están pendientes de conectar.'));
      const stats=element('button','Ver estadísticas por proveedor');stats.type='button';stats.onclick=()=>load(2);panel.append(stats);
      if (rows.length) panel.append(renderRecords({},rows.map(({game_slug,launch_requests,frames_loaded,exits_before_load})=>
        ({Juego:game_slug,launch_requests,frames_loaded,exits_before_load})),8));
      else panel.append(element('p','Nexus todavía no registró actividad de Playgama en este período.'));
      return panel;
    }],
    ['Otros proveedores',async()=>{
      const panel=element('div');
      const providers=(await api('/admin/providers')).filter(({name})=>!['adsterra','playgama'].includes(name.trim().toLowerCase()));
      panel.append(element('p','Los proveedores registrados aparecen aquí. Cada uno necesita una conexión de reportes para mostrar ingresos.'));
      if (providers.length) panel.append(renderRecords({},providers.map(({name,approved})=>({
        Proveedor:name, Estado:approved?'Aprobado en Nexus':'Pendiente en Nexus', Reporte:'Sin conexión',
      })),8));
      const manage=element('button','Administrar proveedores');
      manage.type='button';
      manage.onclick=()=>load(sections.findIndex(section=>section.path==='/admin/providers'));
      panel.append(manage);
      return panel;
    }],
    ['Registros manuales',async()=>renderSummary(await api('/admin/monetization'))],
  ];
  let request=0;
  const buttons=sources.map(([name],i)=>{
    const button=element('button',name);
    button.type='button';
    button.onclick=()=>void show(i);
    return button;
  });
  async function show(index) {
    const id=++request;
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===index)));
    const pending=element('p','Cargando reporte…');
    pending.setAttribute('role','status');
    detail.replaceChildren(pending);
    try {
      const panel=await sources[index][1]();
      if (id===request) detail.replaceChildren(panel);
    } catch {
      if (id!==request) return;
      const retry=element('button','Reintentar reporte');
      retry.type='button';
      retry.onclick=()=>void show(index);
      detail.replaceChildren(element('p','No se pudo cargar esta fuente.'),retry);
    }
  }
  controls.append(...buttons);
  view.append(controls,detail);
  void show(0);
  return view;
}

function renderSummary({totals,games,display_ready:displayReady}){
  const view=element('div'),cards=element('dl');
  cards.className='metric-cards';
  const recorded=totals.reported_days>0;
  const revenue=Number(totals.revenue_cents),cost=Number(totals.cost_cents),impressions=Number(totals.ad_impressions);
  const metrics=[
    ['Ingresos registrados manualmente',recorded?usd.format(revenue/100):'Sin reportes'],
    ['Costos registrados',recorded?usd.format(cost/100):'Sin reportes'],
    ['Resultado estimado',recorded?usd.format((revenue-cost)/100):'Sin reportes'],
    ['Impresiones del proveedor',recorded?impressions:'Sin reportes'],
    ['Ingresos por mil impresiones',impressions?usd.format(revenue*10/impressions):'Sin datos'],
    ['Vistas del catálogo con consentimiento',totals.catalog_views],
    ['Partidas propias iniciadas con cuenta',games.reduce((total,game)=>total+Number(game.starts),0)],
  ];
  for(const [label,value] of metrics){
    const card=element('div');
    card.append(element('dt',label),element('dd',value));cards.append(card);
  }
  const edit=element('button','Registrar ingresos y costos');
  edit.type='button';edit.onclick=()=>load(1);
  view.append(element('p','Últimos 30 días · '+totals.reported_days+' días con reporte manual. Importes en USD.'),cards,edit,
    element('p',displayReady?'El servidor tiene un proveedor configurado. Confirma la entrega en su panel de informes.':'Publicación de anuncios bloqueada en el servidor.'),
    element('h3','Qué revisar'));
  const tips=element('ul');
  if(!recorded)tips.append(element('li','Registra las cifras del informe del proveedor cuando estén disponibles.'));
  if(recorded && cost>revenue)tips.append(element('li','Los costos registrados superan los ingresos estimados. Revisa el gasto y el rendimiento antes de ampliarlo.'));
  if(games.length){
    tips.append(element('li',games[0].title+' encabeza los inicios de partida registrados ('+games[0].starts+').'));
    const candidate=games.find(game=>game.starts>=20 && game.closes/game.starts<0.5);
    if(candidate)tips.append(element('li','Revisa el tutorial y la estabilidad de '+candidate.title+'. Menos de la mitad de sus inicios tienen un cierre válido registrado.'));
  }else tips.append(element('li','Aún no hay partidas registradas para comparar juegos.'));
  view.append(tips,barChart('Juegos propios · partidas iniciadas',games.slice(0,8),'starts','title'),
    element('p','Incluye partidas de usuarios con cuenta. Los ingresos reportados corresponden al sitio completo. Las aperturas de juegos asociados se consultan en su propia sección.'),
  );
  const details=element('details');
  details.append(element('summary','Ver sesiones y duración por juego'),
    renderRecords({},games.map(({title,starts,closes,average_seconds})=>({title,starts,closes,average_seconds}))));
  view.append(details);
  return view;
}
function renderRows(section,data, sourceRows=data){
  if(!Array.isArray(data)){
    const dl=element('dl');
    for(const [key,value] of Object.entries(data)){
      dl.append(element('dt',metrics[key]||key),element('dd',value??'Sin datos'));
    }
    dl.append(element('p','Las estadísticas de partidas incluyen sesiones registradas por jugadores con cuenta.'));
    return dl;
  }
  if(!data.length)return element('p','No hay registros.');
  const table=element('table'),head=element('thead'),headRow=element('tr'),body=element('tbody');
  const columns=Object.keys(data[0]);
  for(const name of columns){const cell=element('th',labels[name]||name);cell.scope='col';headRow.append(cell);}
  if(section.fields)headRow.append(element('th','Acciones'));
  head.append(headRow);
  for(const [index,row] of data.entries()){
    const tr=element('tr');
    for(const column of columns)tr.append(element('td',['revenue_cents','cost_cents'].includes(column)?usd.format(row[column]/100):String(row[column]??'—')));
    if(section.fields){
      const cell=element('td'),edit=element('button','Editar');
      edit.type='button';edit.onclick=()=>{updateForm(section,sourceRows[index]);$('editor').querySelector('input:not([readonly]),button')?.focus();};
      cell.append(edit);tr.append(cell);
    }
    body.append(tr);
  }
  table.append(head,body);
  return table;
}
function renderRecords(section,data,pageSize=20) {
  if(!Array.isArray(data) || data.length===0)return renderRows(section,data);
  const result=element('div'), tools=element('div'), label=element('label','Buscar registros ');
  const search=element('input'), count=element('output'), table=element('div');
  const previous=element('button','Anterior'), next=element('button','Siguiente');
  let offset=0;
  search.type='search';
  previous.type=next.type='button';
  tools.className='record-tools';
  table.className='record-table';
  label.append(search);
  tools.append(label,count,previous,next);
  result.append(tools,table);
  function update() {
    const query=search.value.trim().toLocaleLowerCase('es');
    const matches=data.filter(row=>Object.values(row).some(value=>String(value??'').toLocaleLowerCase('es').includes(query)));
    const end=Math.min(offset+pageSize,matches.length);
    count.textContent=matches.length ? (offset+1)+'–'+end+' de '+matches.length : '0 registros';
    previous.disabled=offset===0;
    next.disabled=end===matches.length;
    table.replaceChildren(renderRows(section,matches.slice(offset,end)));
  }
  search.oninput=()=>{offset=0;update();};
  previous.onclick=()=>{offset-=pageSize;update();};
  next.onclick=()=>{offset+=pageSize;update();};
  update();
  return result;
}

async function load(index,message){
  const id=++loadGeneration;
  current=index;
  $('records').closest('.dashboard-content').scrollTop=0;
  $('admin-section-select').value=String(index);
  const section=sections[index];
  $('heading').textContent=section.title;$('admin-status').textContent='Cargando…';
  $('records').replaceChildren();$('editor').hidden=true;
  for(const node of $('tabs').querySelectorAll('[data-section]')){
    const selected=Number(node.dataset.section)===index;
    node.setAttribute('aria-current',String(selected));
    if(selected)node.closest('details').open=true;
  }
  try{
    const data=section.summary ? null : await api(section.path);
    const adConfiguration=section.path==='/admin/ads'
      ? await api('/ads/display',{authenticated:false}).catch(()=>null) : null;
    const directConfig=section.path==='/admin/ads' ? await api('/admin/direct-selection-config').catch(()=>null) : null;
    const gameTraffic=section.path==='/admin/statistics' ? await api('/admin/game-traffic').catch(()=>null) : null;
    if(id!==loadGeneration)return;
    updateForm(section);$('records').replaceChildren(section.path==='/admin/statistics' ? renderGameTraffic(data,gameTraffic) : section.path==='/admin/ads' ? renderAdPlacements(section,data,adConfiguration,directConfig)
      : section.shortener ? renderShortener(data) : renderSection(section,data));
    $('admin-status').textContent=message||'';
    if(section.overview){
      const [traffic,monetization]=await Promise.allSettled([api('/admin/district-traffic'),api('/admin/monetization')]);
      if(id===loadGeneration)renderOverviewMetrics($('ecosystem-metrics'),
        traffic.status==='fulfilled' && Array.isArray(traffic.value) ? traffic.value : null,
        monetization.status==='fulfilled' && monetization.value.totals ? monetization.value : null);
    }
  }catch(error){
    if(id!==loadGeneration)return;
    $('admin-status').textContent=error.message;
    const retry=element('button','Reintentar');
    retry.type='button';
    retry.onclick=()=>load(index);
    $('records').replaceChildren(retry);
  }
}
async function init(){
  if(!await session()){
    $('admin-status').textContent='Inicia sesión con una cuenta administradora.';$('login').hidden=false;return;
  }
  const profile=await api('/me');
  if(profile.role!=='admin'){$('admin-status').textContent='Tu cuenta no tiene acceso administrativo.';return;}
  const mobileNav=$('admin-section-select');
  mobileNav.onchange=()=>load(Number(mobileNav.value));
  for(const group of navigation){
    const options=element('optgroup');
    options.label=group.label;
    mobileNav.append(options);
    const container=element('details'), summary=element('summary'), items=element('div');
    container.className='admin-nav-group';
    container.setAttribute('name','admin-navigation');
    items.className='admin-nav-items';
    summary.append(icon(group.icon),element('span',group.label));
    container.append(summary,items);
    for(const index of group.sections){
      const option=element('option',sections[index].title);
      option.value=String(index);
      options.append(option);
      const button=element('button',sections[index].title);
      button.type='button';
      button.dataset.section=index;
      button.onclick=()=>load(index);
      items.append(button);
    }
    $('tabs').append(container);
  }
  const ads=document.querySelectorAll('.admin-page > .game-page-ad, .admin-page > .game-page-promotion');
  $('records').after(...ads);
  $('dashboard').hidden=false;
  await load(21);
}
init().catch(()=>{$('admin-status').textContent='No se pudo verificar el acceso.';});

