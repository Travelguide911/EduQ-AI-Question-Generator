import { Question, OutputType, DifficultyLevel } from './types';

// --- EASY QUESTIONS ---
export const MULTIPLE_CHOICE_QUESTIONS_EASY: Question[] = [
  {
    id: 1,
    questionText: 'What is the main purpose of photosynthesis?',
    options: [
      { text: 'To produce oxygen for animals to breathe', isCorrect: false },
      { text: 'To convert light energy into chemical energy in the form of glucose', isCorrect: true, explanation: 'This is the core function of photosynthesis, creating usable energy (glucose) for the plant from sunlight.' },
      { text: 'To absorb water from the soil', isCorrect: false },
      { text: 'To release carbon dioxide into the atmosphere', isCorrect: false },
    ],
  },
  {
    id: 2,
    questionText: 'Which pigment is responsible for capturing light energy in plants?',
    options: [
      { text: 'Carotene', isCorrect: false },
      { text: 'Xanthophyll', isCorrect: false },
      { text: 'Chlorophyll', isCorrect: true, explanation: 'Chlorophyll is the green pigment in chloroplasts that absorbs sunlight, initiating the photosynthetic process.' },
      { text: 'Anthocyanin', isCorrect: false },
    ],
  },
  {
    id: 3,
    questionText: 'What are the reactants (inputs) for photosynthesis?',
    options: [
      { text: 'Oxygen and Glucose', isCorrect: false },
      { text: 'Water, Carbon Dioxide, and Sunlight', isCorrect: true, explanation: 'These are the three essential inputs, or reactants, that a plant uses to perform photosynthesis.' },
      { text: 'Oxygen and Water', isCorrect: false },
      { text: 'Glucose and Carbon Dioxide', isCorrect: false },
    ],
  },
];

export const TRUE_FALSE_QUESTIONS_EASY: Question[] = [
  {
    id: 1,
    questionText: 'Photosynthesis occurs in the mitochondria of plant cells.',
    options: [
      { text: 'True', isCorrect: false },
      { text: 'False', isCorrect: true, explanation: 'Photosynthesis occurs in the chloroplasts, not the mitochondria. Mitochondria are responsible for cellular respiration.' },
    ],
  },
  {
    id: 2,
    questionText: 'Oxygen is a waste product of photosynthesis.',
    options: [
      { text: 'True', isCorrect: true, explanation: 'While essential for animals, oxygen is a byproduct released by plants during the splitting of water molecules in photosynthesis.' },
      { text: 'False', isCorrect: false },
    ],
  },
  {
    id: 3,
    questionText: 'All plants require sunlight to perform photosynthesis.',
    options: [
      { text: 'True', isCorrect: true, explanation: 'Sunlight provides the necessary light energy that powers the chemical reactions of photosynthesis.' },
      { text: 'False', isCorrect: false },
    ],
  },
];


// --- MEDIUM QUESTIONS ---
export const MULTIPLE_CHOICE_QUESTIONS_MEDIUM: Question[] = [
  {
    id: 1,
    questionText: 'What is the primary role of stomata during photosynthesis?',
    options: [
      { text: 'To absorb sunlight', isCorrect: false },
      { text: 'To facilitate gas exchange (CO2 in, O2 out)', isCorrect: true, explanation: 'Stomata are small pores on the leaf surface that open and close to allow carbon dioxide to enter and oxygen to be released.' },
      { text: 'To transport water from the roots', isCorrect: false },
      { text: 'To store glucose', isCorrect: false },
    ],
  },
  {
    id: 2,
    questionText: 'Photosynthesis is an example of which type of metabolic pathway?',
    options: [
      { text: 'Catabolic (breaks down molecules)', isCorrect: false },
      { text: 'Amphibolic (both breaks down and builds)', isCorrect: false },
      { text: 'Anabolic (builds molecules)', isCorrect: true, explanation: 'Anabolic pathways synthesize complex molecules from simpler ones. Photosynthesis builds glucose (a complex molecule) from CO2 and water (simpler molecules).' },
      { text: 'Cyclic (regenerates starting molecule only)', isCorrect: false },
    ],
  },
];

export const TRUE_FALSE_QUESTIONS_MEDIUM: Question[] = [
    {
    id: 1,
    questionText: 'The light-dependent reactions of photosynthesis produce ATP and NADPH.',
    options: [
      { text: 'True', isCorrect: true, explanation: 'ATP and NADPH are energy-carrying molecules produced during the light-dependent reactions, which then power the Calvin cycle (light-independent reactions).' },
      { text: 'False', isCorrect: false },
    ],
  },
  {
    id: 2,
    questionText: 'Plants appear green because the chlorophyll pigment absorbs green light.',
    options: [
      { text: 'True', isCorrect: false },
      { text: 'False', isCorrect: true, explanation: 'Chlorophyll absorbs red and blue light most effectively and reflects green light, which is why plants appear green to our eyes.' },
    ],
  },
];

// --- HARD QUESTIONS ---
export const MULTIPLE_CHOICE_QUESTIONS_HARD: Question[] = [
    {
    id: 1,
    questionText: 'In which specific part of the chloroplast do the Calvin cycle reactions (light-independent reactions) occur?',
    options: [
      { text: 'Thylakoid membrane', isCorrect: false },
      { text: 'Stroma', isCorrect: true, explanation: 'The stroma is the fluid-filled space within the chloroplast that surrounds the thylakoids. It contains the enzymes necessary for the Calvin cycle.' },
      { text: 'Outer membrane', isCorrect: false },
      { text: 'Grana', isCorrect: false },
    ],
  },
  {
    id: 2,
    questionText: 'What is the primary function of the enzyme RuBisCO in the Calvin cycle?',
    options: [
      { text: 'To generate ATP', isCorrect: false },
      { text: 'To split water molecules', isCorrect: false },
      { text: 'To fix atmospheric carbon dioxide into an organic molecule', isCorrect: true, explanation: 'RuBisCO is the enzyme that catalyzes the first major step of carbon fixation, combining CO2 with RuBP.' },
      { text: 'To absorb photons of light', isCorrect: false },
    ],
  },
];

export const TRUE_FALSE_QUESTIONS_HARD: Question[] = [
    {
    id: 1,
    questionText: 'C4 plants are more photosynthetically efficient in hot, dry climates than C3 plants primarily because their unique anatomy minimizes photorespiration.',
    options: [
      { text: 'True', isCorrect: true, explanation: 'C4 plants have a specialized leaf anatomy and biochemical pathway that concentrates CO2, reducing the wasteful process of photorespiration that is more common in C3 plants in hot conditions.' },
      { text: 'False', isCorrect: false },
    ],
  },
];

// --- NEW QUESTION TYPES ---
export const FILL_IN_THE_BLANK_QUESTIONS: Question[] = [
  {
    id: 1,
    questionText: 'The green pigment found in plants that is essential for photosynthesis is called ___.',
    options: [{ text: 'chlorophyll', isCorrect: true }],
  },
  {
    id: 2,
    questionText: 'Photosynthesis primarily produces glucose, a type of ___, which provides energy for the plant.',
    options: [{ text: 'sugar', isCorrect: true }],
  },
];

export const SHORT_ANSWER_QUESTIONS: Question[] = [
  {
    id: 1,
    questionText: 'Briefly explain why oxygen is considered a byproduct of photosynthesis.',
    options: [],
  },
];

export const ESSAY_QUESTIONS: Question[] = [
  {
    id: 1,
    questionText: 'Discuss the importance of photosynthesis for life on Earth, including its role in energy flow and the carbon cycle.',
    options: [],
  },
];

export const MATCHING_QUESTIONS: Question[] = [
  {
    id: 1,
    questionText: 'Match the term with its correct description.',
    options: [],
    matchingPrompts: [
      'Chloroplast',
      'Stomata',
      'Glucose',
      'Thylakoid',
    ],
    matchingAnswers: [
      'The organelle where photosynthesis occurs.',
      'Pores on the leaf surface for gas exchange.',
      'The sugar produced by photosynthesis.',
      'A flattened sac inside the chloroplast where light-dependent reactions take place.',
    ],
  },
];


// --- LESSON SUMMARY ---
export const LESSON_SUMMARY: string = `Photosynthesis is a vital process where green plants, algae, and some bacteria convert light energy into chemical energy. It uses sunlight, water, and carbon dioxide as reactants. The primary pigment involved is chlorophyll, which absorbs light. The process occurs in chloroplasts and produces glucose (a sugar that provides energy for the plant) and oxygen as a byproduct, which is released into the atmosphere. This process is fundamental to life on Earth, providing the primary source of energy for most ecosystems and producing the oxygen we breathe.`;


// --- STRUCTURED DATA ---
export const ALL_QUESTIONS = {
  [OutputType.MultipleChoice]: {
    [DifficultyLevel.Easy]: MULTIPLE_CHOICE_QUESTIONS_EASY,
    [DifficultyLevel.Medium]: MULTIPLE_CHOICE_QUESTIONS_MEDIUM,
    [DifficultyLevel.Hard]: MULTIPLE_CHOICE_QUESTIONS_HARD,
  },
  [OutputType.TrueFalse]: {
    [DifficultyLevel.Easy]: TRUE_FALSE_QUESTIONS_EASY,
    [DifficultyLevel.Medium]: TRUE_FALSE_QUESTIONS_MEDIUM,
    [DifficultyLevel.Hard]: TRUE_FALSE_QUESTIONS_HARD,
  },
  [OutputType.FillInTheBlank]: {
    [DifficultyLevel.Easy]: FILL_IN_THE_BLANK_QUESTIONS,
    [DifficultyLevel.Medium]: FILL_IN_THE_BLANK_QUESTIONS,
    [DifficultyLevel.Hard]: FILL_IN_THE_BLANK_QUESTIONS,
  },
  [OutputType.ShortAnswer]: {
    [DifficultyLevel.Easy]: SHORT_ANSWER_QUESTIONS,
    [DifficultyLevel.Medium]: SHORT_ANSWER_QUESTIONS,
    [DifficultyLevel.Hard]: SHORT_ANSWER_QUESTIONS,
  },
  [OutputType.Essay]: {
    [DifficultyLevel.Easy]: ESSAY_QUESTIONS,
    [DifficultyLevel.Medium]: ESSAY_QUESTIONS,
    [DifficultyLevel.Hard]: ESSAY_QUESTIONS,
  },
  [OutputType.Matching]: {
    [DifficultyLevel.Easy]: MATCHING_QUESTIONS,
    [DifficultyLevel.Medium]: MATCHING_QUESTIONS,
    [DifficultyLevel.Hard]: MATCHING_QUESTIONS,
  },
};