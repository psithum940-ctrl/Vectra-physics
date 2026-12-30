import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Circle,
  Search,
} from 'lucide-react';
import { Chapter, PracticeProblem } from '../types';
import { MathBlock, MathText } from './MathText';
import { PhysicsSimulation } from './PhysicsSimulation';
import { ProblemCard } from './ProblemCard';

interface ChapterWorkspaceProps {
  chapters: Chapter[];
  activeChapterId: string;
  onSelectChapter: (id: string) => void;
  readSectionIds: string[];
  onToggleReadSection: (sectionId: string) => void;
  bookmarkedIds: Set<string>;
  solvedIds: Set<string>;
  onToggleBookmark: (problem: PracticeProblem) => void;
  onToggleSolved: (problemId: string) => void;
  onJumpToPracticeSearch: (query: string) => void;
  bookmarkedChapters: string[];
  onToggleBookmarkChapter: (chapterId: string) => void;
}

export const ChapterWorkspace: React.FC<ChapterWorkspaceProps> = ({
  chapters,
  activeChapterId,
  onSelectChapter,
  readSectionIds,
  onToggleReadSection,
  bookmarkedIds,
  solvedIds,
  onToggleBookmark,
  onToggleSolved,
  onJumpToPracticeSearch,
  bookmarkedChapters,
  onToggleBookmarkChapter,
}) => {
  const [activeTab, setActiveTab] = useState<'theory' | 'formulas' | 'practice'>('theory');

  const chapterIndex = Math.max(
    0,
    chapters.findIndex((c) => c.id === activeChapterId),
  );
  const chapter = chapters[chapterIndex];
  const prevChapter = chapterIndex > 0 ? chapters[chapterIndex - 1] : null;
  const nextChapter = chapterIndex < chapters.length - 1 ? chapters[chapterIndex + 1] : null;
  const isChapterSaved = bookmarkedChapters.includes(chapter.id);

  const handleSelectChapter = (id: string) => {
    onSelectChapter(id);
    setActiveTab('theory');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const readCount = chapter.sections.filter((s) => readSectionIds.includes(s.id)).length;
  const solvedCount = chapter.problems.filter((p) => solvedIds.has(p.id)).length;

  return (
    <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-8 lg:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Chapter Sidebar */}
        <aside className="lg:col-span-3 lg:sticky lg:top-24">
          <div className="pb-3 mb-2 border-b border-slate-200 flex items-baseline justify-between">
            <h2 className="font-sans text-xs font-semibold text-slate-500">Syllabus chapters</h2>
            <span className="font-mono text-xs text-slate-400 tabular-nums">{chapters.length}</span>
          </div>

          <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
            {chapters.map((ch) => {
              const isActive = ch.id === chapter.id;
              const chRead = ch.sections.filter((s) => readSectionIds.includes(s.id)).length;
              const complete = chRead === ch.sections.length && ch.sections.length > 0;
              return (
                <button
                  key={ch.id}
                  onClick={() => handleSelectChapter(ch.id)}
                  className={`flex items-center justify-between gap-2.5 text-left px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer shrink-0 lg:shrink lg:w-full ${
                    isActive
                      ? 'bg-white border border-slate-200 text-[#0F172A] font-semibold shadow-2xs'
                      : 'border border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                      {ch.number}
                    </span>
                    <span className="truncate whitespace-nowrap">{ch.shortTitle}</span>
                  </span>
                  {complete && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] shrink-0 hidden lg:block" />
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Chapter Content */}
        <div className="lg:col-span-9 min-w-0 space-y-8">
          {/* Chapter Title Header */}
          <header className="pb-6 border-b border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-medium text-slate-700">
                  Chapter {chapter.number}
                </span>
                <span aria-hidden="true">·</span>
                <span>{chapter.level}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{chapter.estimatedMinutes} min read</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {readCount}/{chapter.sections.length} sections read
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {solvedCount}/{chapter.problems.length} solved
                </span>
              </div>

              <button
                onClick={() => onToggleBookmarkChapter(chapter.id)}
                className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  isChapterSaved
                    ? 'border-[#1D4ED8]/30 bg-[#1D4ED8]/6 text-[#1D4ED8]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" fill={isChapterSaved ? 'currentColor' : 'none'} />
                {isChapterSaved ? 'Saved' : 'Save chapter'}
              </button>
            </div>

            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight text-balance">
              {chapter.title}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-600 max-w-3xl">
              {chapter.overview}
            </p>

            {/* Segmented Tab Bar */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                {(
                  [
                    { id: 'theory', label: 'Theory & Lab' },
                    { id: 'formulas', label: `Formulas (${chapter.formulas.length})` },
                    { id: 'practice', label: `Practice (${chapter.problems.length})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => onJumpToPracticeSearch(chapter.title)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E3A8A] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5" />
                Generate more problems on this chapter
              </button>
            </div>
          </header>

          {/* Theory & Lab View */}
          {activeTab === 'theory' && (
            <div className="space-y-8">
              {chapter.sections.map((section, idx) => {
                const isRead = readSectionIds.includes(section.id);
                return (
                  <section
                    key={section.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs font-mono text-slate-400 tabular-nums mb-1">
                          Section {chapter.number}.{idx + 1}
                        </p>
                        <h2 className="font-editorial text-2xl font-semibold text-slate-900">
                          {section.title}
                        </h2>
                        <p className="text-sm text-slate-600 mt-1">{section.summary}</p>
                      </div>

                      <button
                        onClick={() => onToggleReadSection(section.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                          isRead
                            ? 'border-[#059669]/30 bg-[#059669]/8 text-[#059669]'
                            : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                        }`}
                      >
                        {isRead ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Circle className="w-3.5 h-3.5" />
                        )}
                        {isRead ? 'Read' : 'Mark read'}
                      </button>
                    </div>

                    <div className="space-y-3 text-[15px] leading-relaxed text-slate-700">
                      {section.content.map((para, pIdx) => (
                        <p key={pIdx}>
                          <MathText text={para} />
                        </p>
                      ))}
                    </div>

                    {section.equations.length > 0 && (
                      <div className="space-y-3 pt-1">
                        {section.equations.map((eq, eIdx) => (
                          <div
                            key={eIdx}
                            className="bg-[#F8F9FB] border border-slate-200 rounded-lg px-5 py-3.5"
                          >
                            <p className="text-xs font-medium text-slate-500 mb-1">{eq.label}</p>
                            <MathBlock latex={eq.latex} />
                            {eq.explanation && (
                              <p className="text-xs text-slate-600 mt-1">
                                <MathText text={eq.explanation} />
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {section.keyDefinition && (
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
                        <span className="font-semibold text-slate-900">
                          Definition — {section.keyDefinition.term}:{' '}
                        </span>
                        <MathText text={section.keyDefinition.statement} />
                      </div>
                    )}

                    {section.examTip && (
                      <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-4 text-sm text-slate-800">
                        <span className="font-semibold text-[#92400E]">Examiner note: </span>
                        <MathText text={section.examTip} />
                      </div>
                    )}
                  </section>
                );
              })}

              {/* Interactive Physics Simulation */}
              <PhysicsSimulation config={chapter.simulation} />

              {/* Keywords footer */}
              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1 pt-2">
                <span className="font-medium text-slate-700">Quick search topics:</span>
                {chapter.keywords.map((kw, idx) => (
                  <React.Fragment key={kw}>
                    <button
                      onClick={() => onJumpToPracticeSearch(kw)}
                      className="hover:text-[#1D4ED8] hover:underline transition-colors cursor-pointer"
                    >
                      {kw}
                    </button>
                    {idx < chapter.keywords.length - 1 && <span aria-hidden="true">·</span>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}

          {/* Formula Reference Sheet */}
          {activeTab === 'formulas' && (
            <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="font-editorial text-xl font-semibold text-slate-900">
                  Formula Reference Sheet
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Core equations, SI units, and validity conditions for {chapter.title}.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#F8F9FB] border-b border-slate-200 text-xs font-medium text-slate-600">
                      <th className="py-3 px-6">Relationship</th>
                      <th className="py-3 px-6">Equation</th>
                      <th className="py-3 px-6">SI Unit</th>
                      <th className="py-3 px-6">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {chapter.formulas.map((f, i) => (
                      <tr key={i} className="align-middle hover:bg-slate-50/60">
                        <td className="py-4 px-6 font-medium text-slate-900 whitespace-nowrap">
                          {f.name}
                        </td>
                        <td className="py-3 px-6 min-w-[200px]">
                          <MathBlock latex={f.latex} className="my-0 text-left" />
                        </td>
                        <td className="py-4 px-6 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {f.units}
                        </td>
                        <td className="py-4 px-6 text-xs text-slate-600 max-w-xs leading-relaxed">
                          <MathText text={f.notes} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Chapter Practice Problems */}
          {activeTab === 'practice' && (
            <div className="space-y-4">
              {chapter.problems.map((problem, idx) => (
                <ProblemCard
                  key={problem.id}
                  problem={problem}
                  index={idx}
                  isBookmarked={bookmarkedIds.has(problem.id)}
                  isSolved={solvedIds.has(problem.id)}
                  onToggleBookmark={onToggleBookmark}
                  onToggleSolved={onToggleSolved}
                />
              ))}

              <div className="pt-2 flex items-center justify-between border-t border-slate-200">
                <p className="text-sm text-slate-600">
                  Want extra exam-style problems tailored to this chapter?
                </p>
                <button
                  onClick={() => onJumpToPracticeSearch(chapter.title)}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Generate custom set
                </button>
              </div>
            </div>
          )}

          {/* Prev / Next Chapter Nav */}
          <div className="pt-6 border-t border-slate-200 flex items-center justify-between gap-4">
            {prevChapter ? (
              <button
                onClick={() => handleSelectChapter(prevChapter.id)}
                className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Chapter {prevChapter.number}:</span>
                <span className="font-medium">{prevChapter.shortTitle}</span>
              </button>
            ) : (
              <span />
            )}

            {nextChapter && (
              <button
                onClick={() => handleSelectChapter(nextChapter.id)}
                className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <span className="hidden sm:inline">Chapter {nextChapter.number}:</span>
                <span className="font-medium">{nextChapter.shortTitle}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
