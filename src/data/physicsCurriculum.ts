import { CHAPTERS_PART_1 } from './chaptersPart1';
import { CHAPTERS_PART_2 } from './chaptersPart2';
import { Chapter, PracticeProblem } from '../types';

export const CHAPTERS: Chapter[] = [...CHAPTERS_PART_1, ...CHAPTERS_PART_2];

export const ALL_LIBRARY_PROBLEMS: PracticeProblem[] = CHAPTERS.flatMap((c) => c.problems);

export const POPULAR_SEARCH_TOPICS: string[] = [
  'Projectile motion',
  'Young double slit',
  'Kirchhoff laws',
  'Photoelectric effect',
  'Escape velocity',
  'RC capacitor discharge',
  'Elastic collisions',
  'Ideal gas law',
];
