// reef/species.js — the field guide and the UI strings.

export const SPECIES = [
  { id: 'clownfish', radius: 6, emoji: '🐠',
    en: { name: 'Clownfish', fact: 'Lives among the stinging tentacles of a sea anemone; a mucus coat keeps it from being stung. Every clownfish hatches male — the largest in a group becomes the female.' } },
  { id: 'blueTang', radius: 11, emoji: '🐟',
    en: { name: 'Blue tang', fact: 'A surgeonfish: a scalpel-sharp spine hides at the base of its tail. Schools graze algae off the reef and keep it from overgrowing the corals.' } },
  { id: 'turtle', radius: 10, emoji: '🐢',
    en: { name: 'Green sea turtle', fact: 'An adult — what you will grow into. Green turtles graze seagrass and algae, and resting on the bottom they can stay under for hours on one breath.' } },
  { id: 'manta', radius: 13, emoji: '🪽',
    en: { name: 'Manta ray', fact: 'A filter-feeder with a wingspan of up to seven metres, and one of the largest brains for its body size of any fish.' } },
  { id: 'jelly', radius: 8, emoji: '🪼',
    en: { name: 'Moon jellyfish', fact: 'No brain, no heart, no bones — its body is more than 95 % water. It drifts with the current and pulses its bell to stay up.' } },
  { id: 'seahorse', radius: 3.2, emoji: '🌿',
    en: { name: 'Seahorse', fact: 'The father carries the eggs in a pouch on his belly and gives birth to the young. Look closely in the seagrass.' } },
  { id: 'clam', radius: 4, emoji: '🐚',
    en: { name: 'Giant clam', fact: 'Algae living in its colourful mantle feed it sunlight-made sugar. Giant clams can weigh over 200 kg and live for more than a century.' } },
  { id: 'shark', radius: 15, emoji: '🦈',
    en: { name: 'Reef shark', fact: 'Reef sharks keep the reef healthy by taking the weak and the sick. They are rarely dangerous to people — but here, hide in the coral.' } },
];

export const TEXT = {
  en: {
    title: 'Coral Light',
    tagline: 'You are a young sea turtle. The reef you grew up on is bleaching — find the seven light pearls and bring its colour back.',
    bleach: 'When the water gets too warm, corals expel the algae that live in their tissue and give them colour. They turn white — that is bleaching.',
    dive: 'Dive in', again: 'Dive again', resume: 'Resume', free: 'Swim free',
    controlsKeys: 'Arrows / WASD steer · Space boost · Q sonar · P pause',
    controlsTouch: 'Left stick steers · ⚡ boost · ◎ sonar',
    pearls: 'Pearls', guide: 'Field guide', energy: 'Energy', depth: 'Depth', lives: 'Lives',
    found: 'New species', pearl: 'Light pearl recovered', healed: 'The reef is getting its colour back',
    bitten: 'The shark got you! Hide among the corals.', sharkNear: 'Shark! Swim low among the corals to hide.',
    hidden: 'Hidden', sonar: 'Sonar', sonarHint: 'nearest pearl',
    wonTitle: 'The reef is alive again', wonText: 'Every pearl is home. Colour, light and life are back.',
    lostTitle: 'The reef will wait', lostText: 'You can try again from the heart of the reef.',
    time: 'Time', species: 'Species', paused: 'Paused', sound: 'Sound', quality: 'Quality',
    who: 'Who plays?', you: 'You', aiPilot: 'AI diver',
    aiNote: 'The AI diver plays only through the game\'s AI contract: it reads what a player sees and calls swim / dive. Outside agents use the same door: window.clarity.',
    low: 'Fast', high: 'Beautiful',
  },
};
