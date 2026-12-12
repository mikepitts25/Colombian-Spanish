import type { Deck } from '../types';

// Instructions refer to existing cards. Never construct a round from a partial collection.
type Cue = [cardId: string, english: string, spanish: string];
type Situation = { id: string; en: string; es: string; cues: [Cue, Cue, Cue]; regional?: boolean };
export const situations: Situation[] = [
  {
    id: 'hello',
    en: 'Meet your host',
    es: 'Conoce a tu anfitrión',
    cues: [
      ['0010', 'Greet your host in the morning.', 'Saluda a tu anfitrión por la mañana.'],
      [
        '0015',
        'Your host introduces you to a neighbor. Say you’re pleased to meet them.',
        'Te presentan a un vecino. Expresa que te alegra conocerlo.',
      ],
      [
        '0016',
        'You’re heading out. Say you’ll see them later.',
        'Vas a salir. Despídete hasta más tarde.',
      ],
    ],
  },
  {
    id: 'breakfast',
    en: 'Breakfast at the bakery',
    es: 'Desayuno en la panadería',
    cues: [
      [
        '0019',
        'Point out the corn cake you’d like with cheese.',
        'Elige la torta de maíz que quieres con queso.',
      ],
      [
        '0024',
        'Name the drink made from roasted beans.',
        'Elige la bebida que se prepara con granos tostados.',
      ],
      [
        '0025',
        'You’re still thirsty. Ask for plain water.',
        'Tienes sed. Elige la bebida que sale del grifo.',
      ],
    ],
  },
  {
    id: 'arrival',
    en: 'Catch your flight',
    es: 'Antes del vuelo',
    cues: [
      [
        '0038',
        'Name the bag you’re packing for the trip.',
        '¿Dónde empacas la ropa para el viaje?',
      ],
      [
        '0045',
        'Tell the driver where your flight leaves from.',
        'Dile al conductor desde dónde sale tu vuelo.',
      ],
      [
        '0244',
        'Which document do you show at the border?',
        '¿Qué documento muestras al pasar la frontera?',
      ],
    ],
  },
  {
    id: 'lunch',
    en: 'Lunch in Bogotá',
    es: 'Almuerzo en Bogotá',
    cues: [
      ['rest-001', 'You just sat down. Ask to see the menu.', 'Acabas de sentarte. Pide la carta.'],
      [
        'rest-002',
        'You can’t decide. Ask for a recommendation.',
        'No te decides. Pide una sugerencia.',
      ],
      [
        'rest-017',
        'Your glass is empty. Ask for more water.',
        'Tu vaso está vacío. Pide que te lo llenen de nuevo.',
      ],
    ],
  },
  {
    id: 'hotel',
    en: 'At the hotel desk',
    es: 'En la recepción del hotel',
    cues: [
      [
        'acc-001',
        'Tell reception you booked in advance.',
        'Explica que apartaste un cuarto con anticipación.',
      ],
      [
        'acc-005',
        'Find out if breakfast costs extra.',
        'Averigua si hay que pagar aparte por la comida de la mañana.',
      ],
      [
        'acc-020',
        'Your room isn’t ready. Ask to leave your bags.',
        'Tu cuarto aún no está listo. Pregunta si pueden guardar tu equipaje.',
      ],
    ],
  },
  {
    id: 'shop',
    en: 'Shopping for a shirt',
    es: 'De compras',
    cues: [
      [
        'phrase-013',
        'There’s no price tag. Ask the price.',
        'La camisa no tiene etiqueta. Pregunta el precio.',
      ],
      [
        'phrase-014',
        'It’s over budget. Ask for a cheaper option.',
        'Es muy cara. Pide una opción más económica.',
      ],
      [
        'phrase-016',
        'You’re out of cash. Ask if you can pay by card.',
        'No tienes efectivo. Pregunta si puedes pagar con tarjeta.',
      ],
    ],
  },
  {
    id: 'friends',
    en: 'Make plans for coffee',
    es: 'Un plan para la tarde',
    cues: [
      ['social-001', 'Invite a friend out for coffee.', 'Invita a un amigo a tomar café.'],
      [
        'social-003',
        'They say yes. Agree on a time.',
        'Acepta la invitación. Pregunta por la hora.',
      ],
      ['social-004', 'Now pick a meeting place.', 'Ahora pregunta por el punto de encuentro.'],
    ],
  },
  {
    id: 'bus',
    en: 'Find your bus',
    es: 'En la parada',
    cues: [
      [
        'transp-013',
        'Find out when the next bus comes.',
        'Averigua cuánto falta para el siguiente bus.',
      ],
      [
        'transp-009',
        'Check the destination before you board.',
        'Confirma el destino antes de subir.',
      ],
      [
        'transp-015',
        'Ask the driver to tell you when you arrive.',
        'Pide al conductor que te avise al llegar.',
      ],
    ],
  },
  {
    id: 'paisa',
    regional: true,
    en: 'Medellín · Party plans',
    es: 'Medellín · Una fiesta',
    cues: [
      [
        '1200',
        'Which word means “buddy” when greeting a friend?',
        '¿Cómo llamarías a un amigo cercano?',
      ],
      [
        '1216',
        'Everyone’s chipping in. Which expression means pooling money?',
        '¿Qué expresión significa reunir dinero entre todos?',
      ],
      [
        '1209',
        'The venue is closed. Which word expresses disappointment?',
        'El lugar está cerrado. ¿Qué palabra expresa decepción?',
      ],
    ],
  },
  {
    id: 'rolo',
    regional: true,
    en: 'Bogotá · A movie night',
    es: 'Bogotá · Noche de cine',
    cues: [
      [
        '1713',
        'A friend suggests a movie. Agree enthusiastically.',
        'Te invitan al cine. Acepta con entusiasmo.',
      ],
      [
        '1715',
        'The line wraps around the block. Which word describes a hassle?',
        'La fila es larguísima. ¿Qué palabra expresa fastidio?',
      ],
      [
        '1714',
        'A friend mentions leaving a bag unattended. Which expression means making yourself an easy target?',
        'Alguien deja un bolso solo. ¿Qué expresión significa exponerse a un riesgo evitable?',
      ],
    ],
  },
  {
    id: 'coast',
    regional: true,
    en: 'Caribbean coast · Old friends',
    es: 'Caribe · Viejos amigos',
    cues: [
      [
        'cost-002',
        'Someone introduces their closest buddy. Which word means friend?',
        'Te presentan a un amigo de toda la vida. ¿Qué palabra se refiere a él?',
      ],
      [
        'cost-008',
        'They’re teasing each other. Which expression means joking around?',
        'Se hacen bromas. ¿Qué expresión describe lo que hacen?',
      ],
      [
        'cost-019',
        'Yesterday’s party left someone with a hangover. What do they call it?',
        'Después de la fiesta alguien tiene resaca. ¿Cómo la llama?',
      ],
    ],
  },
  {
    id: 'cali',
    regional: true,
    en: 'Cali · A night out',
    es: 'Cali · Una salida',
    cues: [
      [
        'val-002',
        'Friends want to go out dancing. Which verb means to party?',
        'Quieren salir a bailar. ¿Qué verbo significa salir de fiesta?',
      ],
      [
        'val-008',
        'Someone waves to get your attention. Which word means “heads up”?',
        'Alguien te pide que prestes atención. ¿Qué palabra usa?',
      ],
      [
        'val-012',
        'The long wait is a nuisance. Which word conveys annoyance?',
        'La espera se hace pesada. ¿Qué palabra expresa molestia?',
      ],
    ],
  },
  {
    id: 'tunja',
    regional: true,
    en: 'Tunja · A café on the square',
    es: 'Tunja · Un café en la plaza',
    cues: [
      [
        'boy-001',
        'Which word addresses your host with warmth and respect?',
        '¿Con qué palabra tratas a tu anfitrión con cariño y respeto?',
      ],
      ['boy-002', 'Order a small coffee with milk.', 'Elige un café pequeño con leche.'],
      [
        'boy-003',
        'They offer sugar. Say you want just a tiny bit.',
        'Te ofrecen azúcar. Indica que quieres muy poquito.',
      ],
    ],
  },
  {
    id: 'boyaca-market',
    regional: true,
    en: 'Boyacá · Market morning',
    es: 'Boyacá · Mañana de mercado',
    cues: [
      [
        'boy-012',
        'A neighbor points out the butcher’s shop. Which local term do you hear?',
        'Te señalan la carnicería. ¿Qué palabra local escuchas?',
      ],
      [
        'boy-019',
        'The vendor holds up a tiny potato. What might they call it?',
        'Te muestran una papa pequeña. ¿Cómo la podrían llamar?',
      ],
      [
        'boy-020',
        'You’re preparing fresh corn. Name the husk you peel off.',
        'Vas a preparar una mazorca. ¿Cómo se llama la envoltura que le quitas?',
      ],
    ],
  },
  {
    id: 'boyaca-weather',
    regional: true,
    en: 'Boyacá · A rainy outing',
    es: 'Boyacá · Un paseo bajo la lluvia',
    cues: [
      [
        'boy-004',
        'The picnic is canceled. Which verb means to lose heart?',
        'Se cancela el paseo. ¿Qué verbo significa desanimarse?',
      ],
      [
        'boy-007',
        'A friend is in a bad mood. Which phrase describes him?',
        'Un amigo está de mal humor. ¿Qué expresión lo describe?',
      ],
      [
        'boy-006',
        'It’s cold outside. Which verb means to snuggle up?',
        'Hace frío. ¿Qué verbo significa acurrucarse?',
      ],
    ],
  },
  {
    id: 'plains',
    regional: true,
    en: 'Los Llanos · A music festival',
    es: 'Los Llanos · Un festival',
    cues: [
      [
        'llan-015',
        'The festival is on a cattle ranch. Which word names the place?',
        'El festival es en una finca ganadera. ¿Cómo se llama ese tipo de finca?',
      ],
      [
        'llan-002',
        'Which word names the traditional music and dance?',
        '¿Cómo se llama la música que se baila en pareja?',
      ],
      [
        'llan-017',
        'Two singers trade improvised verses. What is this exchange called?',
        'Dos cantantes improvisan versos por turnos. ¿Cómo se llama ese intercambio?',
      ],
    ],
  },
];

export function availableSituations(decks: Deck[]) {
  const cards = new Map(
    decks.flatMap((deck) =>
      deck.cards.map((card) => [card.id, { card, deckId: deck.id }] as const),
    ),
  );
  return situations.flatMap((scene) => {
    const turns = scene.cues.flatMap(([id, en, es]) => {
      const entry = cards.get(id);
      return entry && !entry.card.flagged && entry.card.reviewStatus !== 'needs_native'
        ? [{ ...entry, en, es }]
        : [];
    });
    return turns.length === scene.cues.length ? [{ ...scene, turns }] : [];
  });
}
