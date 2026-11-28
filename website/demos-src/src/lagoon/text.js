// lagoon/text.js — the words.

export const TEXT = {
  title: 'The Lagoon Wakes',
  tag: 'Feed the smallest. See who comes.',
  story: 'A pinch of plankton wakes the corals. Corals bring fish, fish bring sharks, and when the lagoon is loud enough, something much bigger hears it.',
  start: 'Wade in',
  howTouch: 'Tap the water to feed it. Pinch to come closer, drag to move, and dive to sit among the corals.',
  howMouse: 'Click the water to feed it. Scroll to come closer, drag to move, and dive to sit among the corals.',
  names: { corals: 'Corals', fish: 'Fish', manta: 'Manta', turtle: 'Turtle', shark: 'Shark', orcas: 'Orcas', breach: 'The leap' },
  came: { corals: 'The corals are opening', fish: 'The first school is in', manta: 'A manta ray glides in', turtle: 'A turtle has come to graze', shark: 'A reef shark is on patrol', orcas: 'Orcas in the channel', breach: 'The leap' },
  hints: {
    corals: 'Scatter plankton near the reef. The current carries it round.',
    fish: 'Keep the corals fed. Fish are on their way.',
    manta: 'A thick bloom brings the mantas.',
    turtle: 'Wake more of the reef, and a turtle will come to graze.',
    shark: 'Feed the schools. Many fish bring sharks.',
    orcas: 'Two sharks and a reef in full colour: the orcas will hear of it.',
    breach: 'Watch the pod.',
    done: 'All seven. The lagoon is awake.',
  },
  count: 'have come', plankton: 'Plankton', fish: 'fish', grown: 'grown',
  closer: 'Closer', further: 'Further back', dive: 'Dive', surface: 'Come up', hour: 'Time of day',
  hours: { sunrise: 'Sunrise', day: 'Day', sunset: 'Sunset', night: 'Night' }, hourIcon: { sunrise: '🌅', day: '☀️', sunset: '🌇', night: '🌙' },
  hintDive: 'Drag to look round, pinch or scroll to swim. Tap to feed what is in front of you.', hintNear: 'Fed corals open, take colour and grow. Dive to see them from beside.', sound: 'Sound', quality: 'Picture', visitors: 'Who has come',
  agent: 'Let an agent tend it', agentOn: 'Agent is tending the lagoon', agentNote: 'It only reads what the page declares readable and calls the three actions it declares.',
  loading: 'Filling the lagoon',
};

/** The seven who come, seen from above: outlines for a 24 × 24 box. */
export const ICONS = {
  corals: 'M12 21v-6m0 0c-3-1-5-3-5-7m5 7c3-1 5-3 5-7m-5 7V5M7 8V5m10 3V5M4 12c1 2 2 3 4 3m12-3c-1 2-2 3-4 3',
  fish: 'M3 12c3-4 8-5 12-2l5-3-1.5 5 1.5 5-5-3c-4 3-9 2-12-2z',
  manta: 'M12 4c1 2 2 3 4 4l6 3-7 2c-1 1-2 2-2.5 3.5L12 22l-.5-5.500C11 15 10 14 9 13l-7-2 6-3c2-1 3-2 4-4z',
  turtle: 'M12 6.500c3 0 5 2.500 5 5.500s-2 5.500-5 5.500-5-2.500-5-5.500 2-5.500 5-5.500zM12 6.500V4M7.500 9 4 6.500M16.500 9 20 6.500M8 16l-2.500 3M16 16l2.500 3',
  shark: 'M2 13c4-5 10-6 16-3l4-3-1 5 1 4-4-2c-3 2-6 2.500-9 2l-2 3-1-4c-1.500-.500-3-1-4-2zM11 8.500 12.500 4l2 5',
  orcas: 'M2 14c2-5 7-8 13-7 3 .500 5 2 7 4-2 3-5 4.500-8 4.500L11 20l-1-5c-3 0-5.500-.200-8-1zM13 7l1-4.500L16.500 8',
  breach: 'M4 20c1-7 4-12 9-15l3 1c-1 5-4 9-8 12zM13 5l1-3M3 21h18M17 15l2-1m-2 4 3 0',
};
