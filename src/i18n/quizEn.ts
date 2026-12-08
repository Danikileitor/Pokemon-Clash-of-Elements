/** Traducción al inglés del cuestionario (las ponderaciones están en `starterQuiz.ts`, comunes a ambos idiomas). */
export const QUIZ_EN: Record<string, { text: string; options: [string, string, string, string] }> = {
  sabado: {
    text: "It's Saturday morning and you have no plans. What do you do?",
    options: [
      'I go for a run or train until I’m exhausted.',
      'I stay in, reading or inventing things.',
      'I go off to explore nature.',
      'I meet up with friends and we improvise.',
    ],
  },
  paisaje: {
    text: 'Which landscape brings you the most calm?',
    options: ['A beach at dawn.', 'A forest after the rain.', 'A snow-covered mountain.', 'A stormy sky on the horizon.'],
  },
  virtud: {
    text: 'What would you say is your greatest virtue?',
    options: [
      'Passion: when something matters to me, I give it my all.',
      'Patience and endurance.',
      'Ingenuity: I always find another way to do it.',
      'Loyalty to the people I love.',
    ],
  },
  problema: {
    text: 'Faced with a hard problem, what do you do?',
    options: [
      'I take it on head-on, no detours.',
      'I look for a clever solution nobody expects.',
      'I ask for help and we solve it as a team.',
      'I calmly wait for the right moment to act.',
    ],
  },
  ritmo: {
    text: 'What pace do you live your days at?',
    options: [
      'Fast and always on the move.',
      'Calm and unhurried.',
      'In bursts: lots of intensity, then rest.',
      'Steady and methodical.',
    ],
  },
  objeto: {
    text: 'You can only carry one item with you at all times. Which do you pick?',
    options: ['A compass.', 'An ancient charm.', 'A multi-tool knife.', 'A flask of something hot.'],
  },
  clima: {
    text: 'What weather do you prefer?',
    options: ['Full summer sun.', 'Steady rain.', 'Snow and freezing air.', 'Strong wind.'],
  },
  papel: {
    text: 'In a group, what role do you usually play?',
    options: [
      'The one who protects the others.',
      'The one who strikes first.',
      'The one who plans everything, a true strategist.',
      'The one who cheers everyone up.',
    ],
  },
  admiracion: {
    text: 'Which quality do you admire most in others?',
    options: ['Strength.', 'Elegance.', 'Mystery.', 'Nobility.'],
  },
  animal: {
    text: 'Which animal do you identify with most?',
    options: ['A wolf.', 'An eagle.', 'A cat.', 'A turtle.'],
  },
  legado: {
    text: 'At the end of the adventure, what would you like people to say about you?',
    options: [
      'That you never gave up.',
      'That you were the wisest person.',
      'That you protected everyone around you.',
      'That you were unstoppable.',
    ],
  },
  ruido: {
    text: 'It’s night and you hear a strange noise in the house. What do you do?',
    options: [
      'I grab the first thing I find and go see what’s going on.',
      'I stay still in the dark and listen.',
      'I turn on every light in the house.',
      'I investigate it methodically, step by step.',
    ],
  },
};
