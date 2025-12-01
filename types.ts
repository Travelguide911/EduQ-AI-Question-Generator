export enum OutputType {
  MultipleChoice = 'MultipleChoice',
  TrueFalse = 'TrueFalse',
  FillInTheBlank = 'FillInTheBlank',
  ShortAnswer = 'ShortAnswer',
  Essay = 'Essay',
  Matching = 'Matching',
  LessonSummary = 'LessonSummary',
}

export enum DifficultyLevel {
  Easy = 'Easy',
  Medium = 'Medium',
  Hard = 'Hard',
}

export interface Option {
  text: string;
  isCorrect: boolean;
  explanation?: string;
}

export interface Question {
  id: number;
  questionText: string;
  options: Option[];
  matchingPrompts?: string[];
  matchingAnswers?: string[];
  matchingExplanations?: string[];
}