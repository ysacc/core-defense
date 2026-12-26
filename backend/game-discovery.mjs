export const categories = [
  { slug:'arcade', name:'Arcade', description:'Juega gratis a juegos arcade online sin descargar. Pon a prueba tus reflejos con Snake, donde anticipas las curvas, o Space Survivor, donde esquivas asteroides mientras aumenta la velocidad.' },
  { slug:'logica', name:'Lógica', description:'Descubre juegos de lógica y rompecabezas gratis online: Sudoku, 2048, Buscaminas, memoria y cartas. Combina fichas, descifra pistas o completa un tablero a tu ritmo desde el navegador.' },
  { slug:'estrategia', name:'Estrategia', description:'Explora juegos de estrategia gratis online. Planifica tus movimientos en el ajedrez, construye defensas para proteger un reactor en Overdrive o administra tus inversiones en Idle Business.' },
  { slug:'supervivencia', name:'Supervivencia', description:'Juega a juegos de supervivencia online gratis. Organiza tu defensa en Zombie Siege, resiste oleadas de zombis y decide cuándo gastar tus monedas entre carriles para mantener tus defensas activas.' },
];

export const gameTips = {
  'click-sprint':['Coloca el dedo o el puntero sobre el botón al comenzar. El contador acepta un clic o toque por acción.',
    'Con cuenta puedes enviar tu récord a revisión. Los resultados verificados aparecen en el ranking.'],
  'ajedrez-clasico':['Desarrolla tus piezas y protege al rey. El enroque es posible si la trayectoria está libre y segura.', 'Antes de coronar un peón, elige la pieza de promoción en el selector.'],
  'umbral-de-sal':['Reúne tres fragmentos antes de buscar la esclusa.', 'Cúbrete cuando estés rodeado para reducir el daño y recuperar carga.', 'En el quinto sector, derrota a Mandíbula antes de salir.'],
  'ruta-de-carga':['Cuenta los pasos antes de salir de una estación.', 'Puedes regresar a una estación para recuperar la batería.', 'Llegar a la salida con la última unidad de energía cuenta como victoria.'],
  'pulso-orbital':['Observa la primera pasada antes de emitir el pulso.', 'La velocidad aumenta después de cada intento.', 'Puedes usar Espacio o tocar el botón de emisión.'],
  gomoku:['Conecta cinco piedras del mismo color en horizontal, vertical o diagonal.', 'Bloquea una línea abierta de cuatro antes de que el rival pueda cerrarla.', 'Crea amenazas en dos direcciones para obligar al rival a dividir su defensa.'],
  'cuatro-en-linea':['Las fichas caen hasta el primer espacio disponible. Controla las columnas centrales para abrir más líneas.', 'Intenta construir dos opciones de victoria simultáneas y bloquea las amenazas directas.'],
  'circuito-lunar':['Pulsar dos veces la misma casilla deshace su efecto. Antes de repetirla, revisa qué vecinas quieres cambiar.',
    'Trabaja de arriba hacia abajo: si queda una luz en la fila superior, prueba la casilla justo debajo. Deja las últimas filas para el final.'],
  overdrive:['Construye las primeras torres antes de iniciar la oleada. Una curva del camino permite atacar al enemigo durante más tiempo.', 'Fusiona torres del mismo tipo y nivel. Conserva una defensa activa mientras preparas la siguiente fusión.'],
  'zombie-siege':['Coloca las barricadas sobre el camino y las armas que atacan a distancia en los puntos laterales.', 'Antes de enviar zombis a un rival, comprueba si esas monedas te harían falta para reforzar tu propio carril. Los otros dos participantes son bots.'],
  'chess-pro':['Selecciona una pieza y revisa las casillas disponibles antes de mover. Esta variante incorpora piezas que cambian los patrones del ajedrez clásico.', 'Después de mover, fíjate en las líneas que acabas de abrir hacia tu rey. Una captura puede dejar una pieza importante desprotegida.'],
  '2048':['Elige una esquina para la ficha más alta. Evita deslizar en la dirección que la saca de esa esquina si tienes una alternativa.', 'Mantén espacio libre junto a las fichas pequeñas para poder unirlas. En este portal puedes recargar y continuar el tablero local.'],
  memoria:['Recuerda la ubicación junto con el símbolo. Si la primera carta coincide con una que ya viste, ve directamente a esa posición.', 'Mide tu avance por intentos. El objetivo es completar las ocho parejas con la menor cantidad posible.'],
  'tres-en-raya':['Revisa primero si puedes completar una línea. Si no puedes y el rival tiene dos marcas alineadas, bloquea la casilla libre.', 'Busca una posición desde la que puedas amenazar dos líneas distintas en el siguiente turno.'],
  buscaminas:['Un número indica cuántas minas rodean esa casilla, incluidas las diagonales.', 'Si todas las minas que señala un número ya están marcadas, el resto de sus vecinas sin marcar son seguras. Cambia de modo antes de abrirlas.'],
  snake:['Deja distancia para girar cuando te acerques a un borde. Una fruta cerca de tu cola puede dejarte sin ruta de salida.', 'Practica en Normal antes de pasar a Rápida. Puedes pausar una partida si necesitas soltar los controles.'],
  sudoku:['Empieza por una fila, columna o bloque de 3 × 3 que ya tenga varios números colocados.', 'Cruza las restricciones. Si un número solo cabe en una casilla de un bloque, colócalo allí y vuelve a revisar las casillas vecinas.'],
  'block-puzzle':['Mira la forma completa de la pieza antes de elegir la celda donde empieza.', 'Mantén zonas amplias sin ocupar. Una línea casi completa puede esperar si colocar una pieza pequeña te deja sin hueco para las grandes.'],
  solitaire:['En las columnas, ordena de mayor a menor alternando colores. En las bases, empieza por el as y sube por palo.', 'Cuando puedas elegir entre dos movimientos, considera el que destapa una carta boca abajo. Esa carta puede abrir nuevas jugadas.'],
  'merge-monsters':['Busca pares del mismo nivel antes de llenar el tablero. Las parejas separadas pueden ser útiles si aún tienes espacio para maniobrar.', 'Después de evolucionar una criatura, revisa si puedes encadenar otra fusión con una criatura del nuevo nivel.'],
  'idle-business':['Pulsa Trabajar para reunir el capital inicial. Compra un negocio cuando puedas empezar a generar ingresos con él.', 'Compara el precio de cada inversión con lo que aporta. El progreso local te permite continuar desde el mismo navegador.'],
  'word-search':['Empieza por una letra poco común de la palabra. Desde allí busca la siguiente letra en las direcciones contiguas.', 'Selecciona los dos extremos de la palabra. Si encuentras primero la última letra, el juego también admite la selección en sentido inverso.'],
  'space-survivor':['Mira la zona donde aparecen los asteroides para anticipar por dónde caerán. Ajusta tu posición antes de que se acerquen a la nave.', 'Evita desplazamientos largos si un movimiento pequeño basta. Mantendrás espacio para esquivar el siguiente obstáculo.'],
};

export const categoryPath = category => '/categorias/' + category.slug + '/';
