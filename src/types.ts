export type Difficulty = 'Foundation' | 'Standard' | 'Challenge';

export type ProblemFormat = 'MCQ' | 'Structured';

export interface FormulaItem {
  name: string;
  latex: string;
  units: string;
  notes: string;
}

export interface TheorySection {
  id: string;
  title: string;
  summary: string;
  content: string[];
  equations: { label: string; latex: string; explanation?: string }[];
  keyDefinition?: { term: string; statement: string };
  examTip?: string;
}

export interface PracticeProblem {
  id: string;
  chapterId: string;
  chapterTitle: string;
  topic: string;
  difficulty: Difficulty;
  format: ProblemFormat;
  marks: number;
  statement: string;
  equationContext?: string;
  options?: string[];
  correctOptionIndex?: number;
  hint: string;
  solutionSteps: string[];
  finalAnswer: string;
  source?: 'library' | 'search' | 'photo';
  createdAt?: string;
}

export interface SimulationConfig {
  type:
    | 'uncertainty'
    | 'projectile'
    | 'circular'
    | 'gravity'
    | 'interference'
    | 'capacitor'
    | 'ideal_gas'
    | 'photoelectric';
  title: string;
  subtitle: string;
}

export interface Chapter {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  level: 'AS Level' | 'A2 Level' | 'AS & A2';
  overview: string;
  estimatedMinutes: number;
  keywords: string[];
  formulas: FormulaItem[];
  sections: TheorySection[];
  simulation: SimulationConfig;
  problems: PracticeProblem[];
}

export type PhotoAnalysisMode = 'solve_and_generate' | 'notes_to_problems';

export interface PhotoAnalysisResult {
  detectedTopic: string;
  detectedChapter: string;
  extractedText: string;
  identifiedVariables: string[];
  workedSolution?: {
    approach: string;
    steps: string[];
    finalAnswer: string;
    commonMistake: string;
  };
  generatedProblems: PracticeProblem[];
}

export interface PhotoSession {
  id: string;
  timestamp: string;
  mode: PhotoAnalysisMode;
  previewUrl: string;
  label: string;
  result: PhotoAnalysisResult;
}

export type AppView = 'home' | 'chapters' | 'practice' | 'photo' | 'bookmarks';
