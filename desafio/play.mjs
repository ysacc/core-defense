import { dailyQuestions } from './questions.mjs';

const $=id=>document.getElementById(id);
const day=new Date().toISOString().slice(0,10);
const questions=dailyQuestions(day);
const storageKey='nexus-daily-challenge-submission';
let answers=[], pending=false;

function readPending() {
  try {
    const saved=JSON.parse(sessionStorage.getItem(storageKey));
    if(saved?.day===day && Array.isArray(saved.answers) &&
      saved.answers.length===questions.length &&
      questions.every(({answer},index)=>answer===saved.answers[index])) return saved.answers;
    sessionStorage.removeItem(storageKey);
  } catch {}
  return [];
}
function clearPending() {
  try { sessionStorage.removeItem(storageKey); } catch {}
}
function render() {
  $('challenge-bar').value=answers.length;
  if(answers.length===questions.length){
    const correct=questions.filter(({answer},index)=>answers[index]===answer).length;
    $('progress').textContent=day;
    $('question').textContent='Resultado: '+correct+'/'+questions.length;
    $('form').hidden=true;
    $('retry').hidden=correct===questions.length;
    if(correct===questions.length){
      try { sessionStorage.setItem(storageKey,JSON.stringify({day,answers})); } catch {}
      void credit();
    }else $('result').textContent='Resuelve las diez operaciones correctamente para recibir los NC.';
    return;
  }
  $('progress').textContent=day+' · '+(answers.length+1)+'/'+questions.length;
  $('question').textContent=questions[answers.length].label+' = ?';
  $('answer').value='';
  $('answer').focus();
}
async function credit() {
  if(pending)return;
  pending=true;
  $('retry-credit').hidden=true;
  $('login').hidden=true;
  $('result').textContent='Comprobando la recompensa…';
  try {
    const {api}=await import('/nexus-auth.mjs');
    const result=await api('/me/daily/challenge',{method:'POST',body:{day,answers}});
    clearPending();
    $('wallet').hidden=false;
    $('result').textContent=result.credited
      ? '+'+result.credited+' NC acreditados. Saldo: '+result.balance+' NC.'
      : 'Ya recibiste la recompensa diaria. Saldo: '+result.balance+' NC.';
  } catch(error) {
    $('login').hidden=error.status!==401;
    $('retry-credit').hidden=error.status===401||error.code==='daily_challenge_expired';
    $('result').textContent=error.status===401
      ? 'Desafío completado. Inicia sesión para acreditar los NC.'
      : error.code==='daily_challenge_expired'
        ? 'Cambió el día del desafío. Recarga para resolver el nuevo.'
        : 'Desafío completado. No pudimos confirmar la acreditación. Puedes reintentar.';
  } finally { pending=false; }
}
$('form').onsubmit=event=>{
  event.preventDefault();
  const value=$('answer').valueAsNumber;
  if(!Number.isInteger(value))return;
  $('result').textContent=value===questions[answers.length].answer?'Correcto':'Respuesta: '+questions[answers.length].answer;
  answers.push(value);
  render();
};
$('retry').onclick=()=>location.reload();
$('retry-credit').onclick=credit;
answers=readPending();
render();
