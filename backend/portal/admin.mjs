import { api, session } from './auth-client.mjs';

const $ = id => document.getElementById(id);
const sections = [
  { title:'Estadísticas', path:'/admin/statistics' },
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
    fields:{ slug:'Ubicación',provider:'Proveedor (opcional)',externalId:'ID externo (opcional)' },
    values:row=>({...row,externalId:row.external_id}) },
  { title:'Transacciones', path:'/admin/wallet/transactions' },
  { title:'Señales de fraude', path:'/admin/fraud' },
  { title:'Errores', path:'/admin/errors' },
  { title:'Auditoría', path:'/admin/audit' },
];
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
    input.type=type;input.name=name;
    input.required=type!=='checkbox' && !label.includes('opcional');
    if(type==='checkbox')input.checked=Boolean(values[name]);
    else input.value=values[name] ?? '';
    if(name===section.key && row[name])input.readOnly=true;
    wrap.append(input);form.append(wrap);
  }
  const submit=element('button',row[section.key]?'Guardar cambios':'Crear');
  submit.type='submit';form.append(submit);
  form.onsubmit=async event=>{
    event.preventDefault();submit.disabled=true;
    const payload={};
    for(const name of Object.keys(section.fields)){
      if(name===section.key)continue;
      const input=form.elements[name];
      if(input.type==='checkbox')payload[name]=input.checked;
      else if(input.type==='number')payload[name]=input.valueAsNumber;
      else if(name==='game')payload[name]=input.value.trim() || null;
      else if(input.value.trim() || !['provider','externalId'].includes(name))payload[name]=input.value.trim();
    }
    const key=section.create?row[section.key]:form.elements[section.key].value.trim();
    try {
      await api(section.url(key),{method:section.create&&!key?'POST':'PUT',body:payload});
      await load(current,'Cambios guardados.');
    } catch(error){$('admin-status').textContent=error.message;submit.disabled=false;}
  };
}
function renderRows(section,data){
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
  for(const name of columns){const cell=element('th',name);cell.scope='col';headRow.append(cell);}
  if(section.fields)headRow.append(element('th','Acciones'));
  head.append(headRow);
  for(const row of data){
    const tr=element('tr');
    for(const column of columns)tr.append(element('td',String(row[column]??'—')));
    if(section.fields){
      const cell=element('td'),edit=element('button','Editar');
      edit.type='button';edit.onclick=()=>{updateForm(section,row);$('editor').querySelector('input:not([readonly]),button')?.focus();};
      cell.append(edit);tr.append(cell);
    }
    body.append(tr);
  }
  table.append(head,body);
  return table;
}
async function load(index,message){
  const id=++loadGeneration;
  current=index;
  const section=sections[index];
  $('heading').textContent=section.title;$('admin-status').textContent='Cargando…';
  $('records').replaceChildren();$('editor').hidden=true;
  for(const [i,node] of [...$('tabs').children].entries())node.setAttribute('aria-current',String(i===index));
  try{
    const data=await api(section.path);
    if(id!==loadGeneration)return;
    updateForm(section);$('records').replaceChildren(renderRows(section,data));
    $('admin-status').textContent=message||'';
  }catch(error){if(id===loadGeneration)$('admin-status').textContent=error.message;}
}
async function init(){
  if(!await session()){
    $('admin-status').textContent='Inicia sesión con una cuenta administradora.';$('login').hidden=false;return;
  }
  const profile=await api('/me');
  if(profile.role!=='admin'){$('admin-status').textContent='Tu cuenta no tiene acceso administrativo.';return;}
  for(const [index,section] of sections.entries()){
    const button=element('button',section.title);
    button.type='button';button.onclick=()=>load(index);$('tabs').append(button);
  }
  $('dashboard').hidden=false;await load(0);
}
init().catch(()=>{$('admin-status').textContent='No se pudo verificar el acceso.';});
