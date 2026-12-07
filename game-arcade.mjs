// Only these engine-owned records can be exported to a profile.
export const records = new Map([
  ['overdrive','core-best'],['2048','nexus-best-2048'],['snake','nexus-best-snake'],
  ['sudoku','nexus-sudoku-best'],['block-puzzle','nexus-best-block-puzzle'],
  ['memoria','nexus-best-memoria'],['click-sprint','nexus-best-click-sprint'],
  ['solitaire','nexus-best-solitaire'],['merge-monsters','nexus-best-merge-monsters'],
  ['idle-business','nexus-best-idle-business'],['word-search','nexus-best-word-search'],
  ['space-survivor','nexus-best-space-survivor'],
]);
export const tutorials = {
  'click-sprint':'Pulsa Empezar y toca o haz clic en el botón durante diez segundos. El juego guarda tu mejor marca en este dispositivo.',
  'ajedrez-clasico':'Selecciona una pieza y elige el destino marcado. Para jugar en línea, comparte una sala privada con otra cuenta.',
  gomoku:'Conecta cinco piedras. Comparte el tablero en local o crea una sala en línea.',
  'cuatro-en-linea':'Elige una columna y conecta cuatro fichas. Puedes compartir el tablero o invitar a otra persona a una sala privada.',
  overdrive:'Elige una torre, toca una plataforma y comienza la oleada. Fusiona torres iguales entre oleadas.',
  'zombie-siege':'Elige una defensa con suficientes monedas y colócala en un carril. Refuerza los carriles con más zombis.',
  'chess-pro':'Selecciona una pieza para descubrir sus movimientos. Luego elige una casilla legal para moverla.',
  '2048':'Usa las flechas o los botones para deslizar las fichas. Dos fichas iguales se fusionan al tocarse.',
  memoria:'Voltea dos cartas. Memoriza su posición cuando los símbolos sean diferentes.',
  'tres-en-raya':'Juegas con X. Completa una línea de tres y bloquea las líneas de la IA.',
  buscaminas:'Abre casillas seguras. Cada número indica minas vecinas. Cambia a modo marcar para señalarlas.',
  snake:'Elige una dirección para empezar. Come frutas y evita los bordes y tu propio cuerpo.',
  sudoku:'Selecciona una casilla vacía y un número. Cada número aparece una vez por fila, columna y bloque.',
  'block-puzzle':'Elige una pieza y toca la celda donde empieza. Completa líneas para liberar espacio.',
  solitaire:'Mueve cartas entre columnas en orden descendente y alternando colores. Completa las bases por palo.',
  'merge-monsters':'Combina monstruos del mismo nivel para evolucionarlos. Mantén espacio en el tablero.',
  'idle-business':'Compra negocios para aumentar tus ingresos. Usa las ganancias para ampliar tu cartera.',
  'word-search':'Selecciona la primera y la última letra de cada palabra. Busca también en diagonal.',
  'space-survivor':'Usa las flechas o los controles táctiles para esquivar los asteroides.',
};

export function playSound() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  const context = new Context();
  const tone = context.createOscillator(), gain = context.createGain();
  tone.type='sine'; tone.frequency.setValueAtTime(520,context.currentTime);
  tone.frequency.exponentialRampToValueAtTime(880,context.currentTime+.14);
  gain.gain.setValueAtTime(.08,context.currentTime);
  gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+.2);
  tone.connect(gain).connect(context.destination); tone.start(); tone.stop(context.currentTime+.23);
  tone.onended = () => context.close().catch(()=>{});
}
