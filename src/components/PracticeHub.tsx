import React, { useMemo, useState } from 'react';
import { Loader2, Search, AlertCircle, BookOpen } from 'lucide-react';
import { Chapter, Difficulty, PracticeProblem } from '../types';
import { POPULAR_SEARCH_TOPICS } from '../data/physicsCurriculum';
import { ProblemCard } from './ProblemCard';

interface PracticeHubProps {
  chapters: Chapter[];
  allLibraryProblems: PracticeProblem[];
  generatedProblems: PracticeProblem[];
  onAddGeneratedProblems: (items: PracticeProblem[]) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  bookmarkedIds: Set<string>;
  solvedIds: Set<string>;
  onToggleBookmark: (problem: PracticeProblem) => void;
  onToggleSolved: (problemId: string) => void;
  onOpenChapter: (chapterId: string) => void;
}

export const PracticeHub: React.FC<PracticeHubProps> = ({
  chapters,
  allLibraryProblems,
  generatedProblems,
  onAddGeneratedProblems,
  searchQuery,
  onSearchQueryChange,
  bookmarkedIds,
  solvedIds,
  onToggleBookmark,
  onToggleSolved,
  onOpenChapter,
}) => {
  const [selectedChapter, setSelectedChapter] = useState<string>('All Chapters');
  const [difficulty, setDifficulty] = useState<Difficulty | 'Mixed'>('Mixed');
  const [formatPref, setFormatPref] = useState<'Mixed' | 'MCQ' | 'Structured'>('Mixed');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastGeneratedQuery, setLastGeneratedQuery] = useState<string | null>(null);

  const combinedProblems = useMemo(
    () => [...generatedProblems, ...allLibraryProblems],
    [generatedProblems, allLibraryProblems],
  );

  const filteredProblems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedProblems.filter((p) => {
      if (selectedChapter !== 'All Chapters' && p.chapterTitle !== selectedChapter) {
        return false;
      }
      if (difficulty !== 'Mixed' && p.difficulty !== difficulty) {
        return false;
      }
      if (formatPref !== 'Mixed' && p.format !== formatPref) {
        return false;
      }
      if (!q) return true;
      return (
        p.topic.toLowerCase().includes(q) ||
        p.chapterTitle.toLowerCase().includes(q) ||
        p.statement.toLowerCase().includes(q) ||
        p.hint.toLowerCase().includes(q)
      );
    });
  }, [combinedProblems, selectedChapter, difficulty, formatPref, searchQuery]);

  const matchedChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return chapters.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.overview.toLowerCase().includes(q) ||
        c.keywords.some((k) => k.toLowerCase().includes(q)),
    );
  }, [chapters, searchQuery]);

  const handleGenerate = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? searchQuery).trim();
    if (!q && selectedChapter === 'All Chapters') {
      setErrorMsg('Enter a topic, concept, or equation (or choose a chapter) to generate problems.');
      return;
    }

    setErrorMsg(null);
    setIsGenerating(true);
    try {
      const res = await fetch('/api/physics/generate-problems', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          chapter: selectedChapter,
          difficulty,
          format: formatPref,
          count: 3,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate practice problems.');
      }
      if (Array.isArray(data.problems) && data.problems.length > 0) {
        onAddGeneratedProblems(data.problems);
        setLastGeneratedQuery(q || selectedChapter);
      } else {
        setErrorMsg('No problems were returned. Try refining your search topic.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 sm:px-8 py-8 lg:py-10 space-y-8">
      <header className="space-y-2 max-w-3xl">
        <p className="text-xs font-medium text-[#1D4ED8]">Search &amp; Practice</p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight text-balance">
          Find or generate A-Level problems by topic
        </h1>
        <p className="text-[15px] text-slate-600 leading-relaxed">
          Search across every chapter theory and worked example, or generate fresh exam-style questions matched to any concept, law, or formula.
        </p>
      </header>

      {/* Search & Filter Control Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleGenerate();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search topic, equation, or law (e.g. Young double slit, Kirchhoff, escape velocity)..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F8F9FB] border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
            />
          </div>

          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              'Generate 3 problems'
            )}
          </button>
        </form>

        {/* Quick Topic Shortcuts */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-slate-500">
          <span className="font-medium text-slate-700">Popular searches:</span>
          {POPULAR_SEARCH_TOPICS.map((topic, idx) => (
            <React.Fragment key={topic}>
              <button
                type="button"
                onClick={() => onSearchQueryChange(topic)}
                className="hover:text-[#1D4ED8] hover:underline transition-colors cursor-pointer"
              >
                {topic}
              </button>
              {idx < POPULAR_SEARCH_TOPICS.length - 1 && <span aria-hidden="true">·</span>}
            </React.Fragment>
          ))}
        </div>

        {/* Filter Row */}
        <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <label htmlFor="chapter-filter" className="block text-xs font-medium text-slate-600 mb-1.5">
              Chapter
            </label>
            <select
              id="chapter-filter"
              value={selectedChapter}
              onChange={(e) => setSelectedChapter(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-[#F8F9FB] border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="All Chapters">All Chapters</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.title}>
                  {c.number}. {c.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 mb-1.5">Difficulty</p>
            <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
              {(['Mixed', 'Foundation', 'Standard', 'Challenge'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`flex-1 py-1.5 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    difficulty === lvl
                      ? 'bg-white text-slate-900 font-medium shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-slate-600 mb-1.5">Format</p>
            <div className="flex gap-1 p-1 bg-slate-100 rounded-lg">
              {(['Mixed', 'MCQ', 'Structured'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormatPref(fmt)}
                  className={`flex-1 py-1.5 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    formatPref === fmt
                      ? 'bg-white text-slate-900 font-medium shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </section>

      {/* Matched Theory Chapters strip when searching */}
      {matchedChapters.length > 0 && (
        <section className="space-y-3">
          <p className="text-xs font-medium text-slate-500">Related theory chapters</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {matchedChapters.map((ch) => (
              <button
                key={ch.id}
                onClick={() => onOpenChapter(ch.id)}
                className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-[#1D4ED8]/40 transition-colors cursor-pointer flex items-start gap-3"
              >
                <BookOpen className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-mono text-slate-400">Chapter {ch.number}</p>
                  <p className="text-sm font-semibold text-slate-900 truncate">{ch.title}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Results Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-200">
        <p className="text-sm font-medium text-slate-800">
          <span className="font-mono tabular-nums">{filteredProblems.length}</span>{' '}
          {filteredProblems.length === 1 ? 'problem' : 'problems'} found
          {lastGeneratedQuery && (
            <span className="text-slate-500 font-normal">
              {' '}
              · latest generated set for “{lastGeneratedQuery}”
            </span>
          )}
        </p>

        {searchQuery && (
          <button
            onClick={() => onSearchQueryChange('')}
            className="text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            Clear search
          </button>
        )}
      </div>

      {/* Problem List */}
      {filteredProblems.length > 0 ? (
        <div className="space-y-4">
          {filteredProblems.map((problem, idx) => (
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
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
          <p className="font-editorial text-xl font-semibold text-slate-900">
            No saved problems match “{searchQuery}”
          </p>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Generate a fresh set of worked A-Level exam questions tailored directly to your search topic.
          </p>
          <button
            onClick={() => handleGenerate()}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer"
          >
            {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            Generate problems for “{searchQuery || selectedChapter}”
          </button>
        </div>
      )}
    </div>
  );
};
