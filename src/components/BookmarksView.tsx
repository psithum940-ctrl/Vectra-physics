import React from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { Chapter, PracticeProblem } from '../types';
import { ProblemCard } from './ProblemCard';

interface BookmarksViewProps {
  chapters: Chapter[];
  bookmarkedProblems: PracticeProblem[];
  bookmarkedChapterIds: string[];
  readSectionIds: string[];
  solvedIds: Set<string>;
  bookmarkedIds: Set<string>;
  onToggleBookmark: (problem: PracticeProblem) => void;
  onToggleSolved: (problemId: string) => void;
  onOpenChapter: (chapterId: string) => void;
  onResetProgress: () => void;
}

export const BookmarksView: React.FC<BookmarksViewProps> = ({
  chapters,
  bookmarkedProblems,
  bookmarkedChapterIds,
  readSectionIds,
  solvedIds,
  bookmarkedIds,
  onToggleBookmark,
  onToggleSolved,
  onOpenChapter,
  onResetProgress,
}) => {
  const savedChapters = chapters.filter((c) => bookmarkedChapterIds.includes(c.id));
  const totalSections = chapters.reduce((sum, c) => sum + c.sections.length, 0);
  const completedSections = chapters.reduce(
    (sum, c) => sum + c.sections.filter((s) => readSectionIds.includes(s.id)).length,
    0,
  );
  const totalLibProblems = chapters.reduce((sum, c) => sum + c.problems.length, 0);
  const solvedLibProblems = chapters.reduce(
    (sum, c) => sum + c.problems.filter((p) => solvedIds.has(p.id)).length,
    0,
  );

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 lg:py-10 space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-[#1D4ED8] mb-1">Bookmarks &amp; Progress</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight">
            Saved study ledger
          </h1>
          <p className="text-sm text-slate-600 mt-2">
            All saved chapters, bookmarked questions, and completion progress are stored in your browser.
          </p>
        </div>

        <button
          onClick={onResetProgress}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-[#DC2626] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset progress
        </button>
      </header>

      {/* Summary Row (unboxed, clean hairline) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-6 pb-8 border-b border-slate-200">
        <div>
          <p className="text-xs text-slate-500">Theory sections read</p>
          <p className="font-mono text-2xl font-medium tabular-nums text-slate-900 mt-1">
            {completedSections}/{totalSections}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Library problems solved</p>
          <p className="font-mono text-2xl font-medium tabular-nums text-slate-900 mt-1">
            {solvedLibProblems}/{totalLibProblems}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Saved chapters</p>
          <p className="font-mono text-2xl font-medium tabular-nums text-slate-900 mt-1">
            {savedChapters.length}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Bookmarked problems</p>
          <p className="font-mono text-2xl font-medium tabular-nums text-slate-900 mt-1">
            {bookmarkedProblems.length}
          </p>
        </div>
      </section>

      {/* Saved Chapters */}
      <section className="space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-slate-900">Saved Chapters</h2>
        {savedChapters.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedChapters.map((ch) => (
              <button
                key={ch.id}
                onClick={() => onOpenChapter(ch.id)}
                className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#1D4ED8]/40 transition-colors cursor-pointer flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-mono text-slate-400">
                    Chapter {ch.number} · {ch.level}
                  </p>
                  <p className="text-base font-semibold text-slate-900 mt-0.5">{ch.title}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            No chapters bookmarked yet. Open any chapter and click “Save chapter” to pin it here.
          </p>
        )}
      </section>

      {/* Bookmarked Practice Problems */}
      <section className="space-y-4">
        <h2 className="font-editorial text-2xl font-semibold text-slate-900">
          Bookmarked Problems
        </h2>
        {bookmarkedProblems.length > 0 ? (
          <div className="space-y-4">
            {bookmarkedProblems.map((p, idx) => (
              <ProblemCard
                key={p.id}
                problem={p}
                index={idx}
                isBookmarked={bookmarkedIds.has(p.id)}
                isSolved={solvedIds.has(p.id)}
                onToggleBookmark={onToggleBookmark}
                onToggleSolved={onToggleSolved}
              />
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            No problems bookmarked yet. Click the bookmark icon on any question from Chapters, Practice, or Photo Lab.
          </p>
        )}
      </section>

      {/* Chapter Progress Ledger Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-editorial text-xl font-semibold text-slate-900">
            Syllabus Coverage
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="py-3 px-6">Chapter</th>
                <th className="py-3 px-6">Level</th>
                <th className="py-3 px-6 text-right">Sections Read</th>
                <th className="py-3 px-6 text-right">Problems Solved</th>
                <th className="py-3 px-6 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {chapters.map((ch) => {
                const secDone = ch.sections.filter((s) => readSectionIds.includes(s.id)).length;
                const probDone = ch.problems.filter((p) => solvedIds.has(p.id)).length;
                return (
                  <tr key={ch.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-6 font-medium text-slate-900">
                      <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                        {ch.number}
                      </span>
                      {ch.title}
                    </td>
                    <td className="py-3.5 px-6 text-xs text-slate-600 whitespace-nowrap">
                      {ch.level}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono text-xs tabular-nums text-slate-700">
                      {secDone} / {ch.sections.length}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono text-xs tabular-nums text-slate-700">
                      {probDone} / {ch.problems.length}
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => onOpenChapter(ch.id)}
                        className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
