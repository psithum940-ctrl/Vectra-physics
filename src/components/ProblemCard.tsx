import React, { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  XCircle,
} from 'lucide-react';
import { PracticeProblem } from '../types';
import { MathBlock, MathText } from './MathText';

interface ProblemCardProps {
  problem: PracticeProblem;
  index?: number;
  isBookmarked: boolean;
  isSolved: boolean;
  onToggleBookmark: (problem: PracticeProblem) => void;
  onToggleSolved: (problemId: string) => void;
}

export const ProblemCard: React.FC<ProblemCardProps> = ({
  problem,
  index,
  isBookmarked,
  isSolved,
  onToggleBookmark,
  onToggleSolved,
}) => {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const isMcqAnswered = problem.format === 'MCQ' && selectedOption !== null;
  const isMcqCorrect =
    isMcqAnswered && selectedOption === (problem.correctOptionIndex ?? 0);

  const handleSelectOption = (idx: number) => {
    setSelectedOption(idx);
    if (idx === (problem.correctOptionIndex ?? 0) && !isSolved) {
      onToggleSolved(problem.id);
    }
  };

  const sourceLabel =
    problem.source === 'photo'
      ? 'From Photo'
      : problem.source === 'search'
        ? 'Custom Search'
        : null;

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-6 transition-colors hover:border-slate-300">
      {/* Unboxed inline metadata row (zero-pill discipline) */}
      <div className="flex items-start justify-between gap-4 mb-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          {typeof index === 'number' && (
            <>
              <span className="font-mono font-medium text-slate-800 tabular-nums">
                Q{String(index + 1).padStart(2, '0')}
              </span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span className="font-medium text-slate-700">{problem.topic}</span>
          <span aria-hidden="true">·</span>
          <span>{problem.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span>{problem.format}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">
            {problem.marks} {problem.marks === 1 ? 'mark' : 'marks'}
          </span>
          {sourceLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#1D4ED8] font-medium">{sourceLabel}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => onToggleSolved(problem.id)}
            title={isSolved ? 'Mark as unsolved' : 'Mark as completed'}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              isSolved
                ? 'text-[#059669] bg-[#059669]/8'
                : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => onToggleBookmark(problem)}
            title={isBookmarked ? 'Remove bookmark' : 'Bookmark problem'}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              isBookmarked
                ? 'text-[#1D4ED8] bg-[#1D4ED8]/8'
                : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Bookmark className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      {/* Statement */}
      <div className="text-[15px] leading-relaxed text-slate-900">
        <MathText text={problem.statement} />
      </div>

      {problem.equationContext && (
        <div className="mt-3 py-2 px-4 bg-[#F8F9FB] rounded-lg border border-slate-100">
          <MathBlock latex={problem.equationContext} />
        </div>
      )}

      {/* MCQ Options */}
      {problem.format === 'MCQ' && problem.options && problem.options.length > 0 && (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {problem.options.map((opt, idx) => {
            const letter = String.fromCharCode(65 + idx);
            const isSelected = selectedOption === idx;
            const isCorrectChoice = idx === (problem.correctOptionIndex ?? 0);

            let stateClass =
              'border-slate-200 bg-[#F8F9FB] text-slate-800 hover:border-slate-300 hover:bg-slate-50';
            if (isMcqAnswered) {
              if (isCorrectChoice) {
                stateClass = 'border-[#059669]/50 bg-[#059669]/8 text-slate-900';
              } else if (isSelected) {
                stateClass = 'border-[#DC2626]/50 bg-[#DC2626]/8 text-slate-900';
              } else {
                stateClass = 'border-slate-100 bg-slate-50 text-slate-500';
              }
            }

            return (
              <button
                key={idx}
                onClick={() => handleSelectOption(idx)}
                className={`flex items-center gap-3 text-left px-4 py-3 rounded-lg border text-sm transition-colors cursor-pointer ${stateClass}`}
              >
                <span className="font-mono text-xs font-semibold text-slate-500 shrink-0">
                  {letter}.
                </span>
                <span className="flex-1">
                  <MathText text={opt} />
                </span>
                {isMcqAnswered && isCorrectChoice && (
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                )}
                {isMcqAnswered && isSelected && !isCorrectChoice && (
                  <XCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {isMcqAnswered && (
        <div
          className={`mt-3 text-xs font-medium flex items-center gap-1.5 ${
            isMcqCorrect ? 'text-[#059669]' : 'text-[#DC2626]'
          }`}
        >
          {isMcqCorrect ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Correct — open the worked derivation below to confirm every step.</span>
            </>
          ) : (
            <>
              <XCircle className="w-4 h-4" />
              <span>Not quite — check the hint or worked derivation below.</span>
            </>
          )}
        </div>
      )}

      {/* Action Controls */}
      <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-4">
        <button
          onClick={() => setShowHint((h) => !h)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Lightbulb className="w-3.5 h-3.5 text-[#B45309]" />
          {showHint ? 'Hide hint' : 'Show hint'}
        </button>

        <button
          onClick={() => setShowSolution((s) => !s)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E3A8A] transition-colors cursor-pointer whitespace-nowrap"
        >
          {showSolution ? 'Hide worked solution' : 'Show worked solution'}
          {showSolution ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      </div>

      {showHint && (
        <div className="mt-3 p-3.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-sm text-slate-800">
          <span className="font-semibold text-[#92400E] mr-1.5">Hint:</span>
          <MathText text={problem.hint} />
        </div>
      )}

      {showSolution && (
        <div className="mt-3 p-4 rounded-lg bg-[#F8F9FB] border border-slate-200 space-y-3">
          <p className="text-xs font-semibold text-slate-700">Worked derivation</p>
          <ol className="space-y-2 text-sm text-slate-800 leading-relaxed list-decimal list-inside">
            {problem.solutionSteps.map((step, i) => (
              <li key={i} className="pl-1">
                <MathText text={step} />
              </li>
            ))}
          </ol>
          <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between gap-4">
            <span className="text-xs font-medium text-slate-500">Final Answer</span>
            <span className="text-sm font-semibold text-slate-900">
              <MathText text={problem.finalAnswer} />
            </span>
          </div>
        </div>
      )}
    </article>
  );
};
