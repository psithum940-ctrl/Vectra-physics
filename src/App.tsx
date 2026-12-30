import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Camera, Menu, Search, X } from 'lucide-react';
import { AppView, PhotoSession, PracticeProblem } from './types';
import { ALL_LIBRARY_PROBLEMS, CHAPTERS } from './data/physicsCurriculum';
import { HERO_PHYSICS_LAB, SAMPLE_PHOTOS } from './data/media';
import { ChapterWorkspace } from './components/ChapterWorkspace';
import { PracticeHub } from './components/PracticeHub';
import { PhotoLab } from './components/PhotoLab';
import { BookmarksView } from './components/BookmarksView';

const STORAGE_KEY = 'vectra_physics_state_v1';

interface PersistedState {
  readSectionIds: string[];
  solvedIds: string[];
  bookmarkedProblems: PracticeProblem[];
  bookmarkedChapters: string[];
  generatedProblems: PracticeProblem[];
  photoSessions: PhotoSession[];
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        readSectionIds: [],
        solvedIds: [],
        bookmarkedProblems: [],
        bookmarkedChapters: [],
        generatedProblems: [],
        photoSessions: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      readSectionIds: Array.isArray(parsed.readSectionIds) ? parsed.readSectionIds : [],
      solvedIds: Array.isArray(parsed.solvedIds) ? parsed.solvedIds : [],
      bookmarkedProblems: Array.isArray(parsed.bookmarkedProblems) ? parsed.bookmarkedProblems : [],
      bookmarkedChapters: Array.isArray(parsed.bookmarkedChapters) ? parsed.bookmarkedChapters : [],
      generatedProblems: Array.isArray(parsed.generatedProblems) ? parsed.generatedProblems : [],
      photoSessions: Array.isArray(parsed.photoSessions) ? parsed.photoSessions : [],
    };
  } catch {
    return {
      readSectionIds: [],
      solvedIds: [],
      bookmarkedProblems: [],
      bookmarkedChapters: [],
      generatedProblems: [],
      photoSessions: [],
    };
  }
}

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeChapterId, setActiveChapterId] = useState<string>(CHAPTERS[0].id);
  const [practiceSearch, setPracticeSearch] = useState('');
  const [homeSearchInput, setHomeSearchInput] = useState('');

  const [state, setState] = useState<PersistedState>(() => loadState());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  const bookmarkedIds = useMemo(
    () => new Set(state.bookmarkedProblems.map((p) => p.id)),
    [state.bookmarkedProblems],
  );
  const solvedIds = useMemo(() => new Set(state.solvedIds), [state.solvedIds]);

  const navigate = (next: AppView) => {
    setView(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openChapter = (chapterId: string) => {
    setActiveChapterId(chapterId);
    setView('chapters');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const jumpToPracticeSearch = (query: string) => {
    setPracticeSearch(query);
    setView('practice');
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleReadSection = (sectionId: string) => {
    setState((prev) => ({
      ...prev,
      readSectionIds: prev.readSectionIds.includes(sectionId)
        ? prev.readSectionIds.filter((id) => id !== sectionId)
        : [...prev.readSectionIds, sectionId],
    }));
  };

  const handleToggleSolved = (problemId: string) => {
    setState((prev) => ({
      ...prev,
      solvedIds: prev.solvedIds.includes(problemId)
        ? prev.solvedIds.filter((id) => id !== problemId)
        : [...prev.solvedIds, problemId],
    }));
  };

  const handleToggleBookmark = (problem: PracticeProblem) => {
    setState((prev) => {
      const exists = prev.bookmarkedProblems.some((p) => p.id === problem.id);
      return {
        ...prev,
        bookmarkedProblems: exists
          ? prev.bookmarkedProblems.filter((p) => p.id !== problem.id)
          : [problem, ...prev.bookmarkedProblems],
      };
    });
  };

  const handleToggleBookmarkChapter = (chapterId: string) => {
    setState((prev) => ({
      ...prev,
      bookmarkedChapters: prev.bookmarkedChapters.includes(chapterId)
        ? prev.bookmarkedChapters.filter((id) => id !== chapterId)
        : [...prev.bookmarkedChapters, chapterId],
    }));
  };

  const handleAddGeneratedProblems = (items: PracticeProblem[]) => {
    setState((prev) => ({
      ...prev,
      generatedProblems: [...items, ...prev.generatedProblems].slice(0, 40),
    }));
  };

  const handleSavePhotoSession = (session: PhotoSession) => {
    setState((prev) => ({
      ...prev,
      photoSessions: [session, ...prev.photoSessions].slice(0, 12),
    }));
  };

  const handleResetProgress = () => {
    setState({
      readSectionIds: [],
      solvedIds: [],
      bookmarkedProblems: [],
      bookmarkedChapters: [],
      generatedProblems: [],
      photoSessions: [],
    });
  };

  const totalFormulas = CHAPTERS.reduce((sum, ch) => sum + ch.formulas.length, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FB] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto h-16 px-5 sm:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            onClick={() => navigate('home')}
            className="font-editorial text-xl font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Vectra Physics
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            {(
              [
                { id: 'chapters', label: 'Chapters' },
                { id: 'practice', label: 'Practice' },
                { id: 'photo', label: 'Photo Lab' },
                { id: 'bookmarks', label: 'Bookmarks' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer py-1 border-b-2 ${
                  view === item.id
                    ? 'text-slate-900 border-[#1D4ED8]'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => navigate('photo')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" />
              Ask by Photo
            </button>

            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-5 py-3 flex flex-col gap-1">
            {(
              [
                { id: 'home', label: 'Overview' },
                { id: 'chapters', label: 'Chapters' },
                { id: 'practice', label: 'Practice' },
                { id: 'photo', label: 'Photo Lab' },
                { id: 'bookmarks', label: 'Bookmarks' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  view === item.id ? 'bg-slate-100 text-slate-900' : 'text-slate-600'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {view === 'home' && (
          <div>
            {/* Editorial Hero Split */}
            <section className="max-w-[1280px] mx-auto px-5 sm:px-8 pt-10 lg:pt-14 pb-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                  <div className="space-y-4">
                    <p className="text-xs font-medium text-[#1D4ED8]">
                      Advanced Level Syllabus · AS &amp; A2
                    </p>
                    <h1 className="font-editorial text-4xl sm:text-5xl font-semibold text-slate-900 leading-[1.1] tracking-tight text-balance">
                      Master every chapter of physics, from derivation to practice
                    </h1>
                    <p className="text-[16px] leading-relaxed text-slate-600 max-w-xl">
                      Structured A-Level theory notes, interactive formula visualizers, search-matched exam problems, and instant problem solving from any textbook photo or handwritten sketch.
                    </p>
                  </div>

                  {/* Direct Search-to-Practice Entry */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      jumpToPracticeSearch(homeSearchInput.trim());
                    }}
                    className="flex flex-col sm:flex-row gap-2.5 max-w-xl"
                  >
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={homeSearchInput}
                        onChange={(e) => setHomeSearchInput(e.target.value)}
                        placeholder="Search a topic (e.g. projectile, Kirchhoff, photoelectric)..."
                        className="w-full pl-10 pr-4 py-3 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-3 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Find problems
                    </button>
                  </form>

                  <div className="flex flex-wrap items-center gap-5 text-sm pt-1">
                    <button
                      onClick={() => openChapter(CHAPTERS[0].id)}
                      className="inline-flex items-center gap-1.5 font-medium text-[#1D4ED8] hover:text-[#1E3A8A] transition-colors cursor-pointer"
                    >
                      Start Chapter 01
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => navigate('photo')}
                      className="inline-flex items-center gap-1.5 font-medium text-slate-700 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      Upload a problem photo
                    </button>
                  </div>
                </div>

                {/* Right Editorial Hero Visual */}
                <div className="lg:col-span-6">
                  <div className="relative h-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                    <img
                      src={HERO_PHYSICS_LAB}
                      alt="Optical glass prism refracting a beam of daylight across a precision laboratory grid"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                    <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-white">
                      <div>
                        <p className="text-xs text-slate-200">Optics &amp; Wave Superposition</p>
                        <p className="font-editorial text-lg font-medium mt-0.5">
                          Refraction, dispersion, and interference theory
                        </p>
                      </div>
                      <button
                        onClick={() => openChapter('waves')}
                        className="text-xs font-medium text-white/95 underline underline-offset-4 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Open Chapter 05
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Full-width quiet summary strip below the hero split */}
              <div className="mt-10 pt-6 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-6">
                <div>
                  <p className="font-mono text-2xl font-medium tabular-nums text-slate-900">
                    {CHAPTERS.length}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Core A-Level chapters</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-medium tabular-nums text-slate-900">
                    {totalFormulas}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Reference formulas with units</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-medium tabular-nums text-slate-900">8</p>
                  <p className="text-xs text-slate-500 mt-0.5">Interactive physics labs</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-medium tabular-nums text-slate-900">
                    {ALL_LIBRARY_PROBLEMS.length + state.generatedProblems.length}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">Worked practice problems</p>
                </div>
              </div>
            </section>

            {/* Chapter Archive Index */}
            <section className="max-w-[1280px] mx-auto px-5 sm:px-8 py-10 border-t border-slate-200">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
                <div>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                    Theory organized by chapter
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Every chapter pairs concise derivations, SI formula tables, a live simulation, and worked problems.
                  </p>
                </div>
                <button
                  onClick={() => navigate('chapters')}
                  className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E3A8A] transition-colors cursor-pointer"
                >
                  Browse full syllabus →
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {CHAPTERS.map((ch) => {
                  const secDone = ch.sections.filter((s) =>
                    state.readSectionIds.includes(s.id),
                  ).length;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => openChapter(ch.id)}
                      className="group text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#1D4ED8]/50 transition-colors cursor-pointer flex flex-col justify-between gap-4"
                    >
                      <div>
                        <p className="text-xs text-slate-500 mb-2">
                          <span className="font-mono text-slate-700">Ch {ch.number}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{ch.level}</span>
                        </p>
                        <h3 className="font-editorial text-lg font-semibold text-slate-900 leading-snug group-hover:text-[#1D4ED8] transition-colors">
                          {ch.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed">
                          {ch.overview}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 tabular-nums">
                        <span>
                          {ch.formulas.length} formulas · {ch.problems.length} problems
                        </span>
                        {secDone > 0 && (
                          <span className="text-[#059669] font-medium">
                            {secDone}/{ch.sections.length} read
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Photo Lab Feature Spotlight */}
            <section className="max-w-[1280px] mx-auto px-5 sm:px-8 py-12 border-t border-slate-200">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
                <div className="max-w-2xl">
                  <p className="text-xs font-medium text-[#1D4ED8] mb-1">Photo Lab</p>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                    Turn any problem photo or whiteboard sketch into worked solutions and new practice sets
                  </h2>
                </div>
                <button
                  onClick={() => navigate('photo')}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Open Photo Lab
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {SAMPLE_PHOTOS.map((sample) => (
                  <button
                    key={sample.id}
                    onClick={() => navigate('photo')}
                    className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-slate-300 transition-colors cursor-pointer"
                  >
                    <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                      <img
                        src={sample.src}
                        alt={sample.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-slate-500">{sample.chapterHint}</p>
                      <p className="text-sm font-semibold text-slate-900 mt-1">{sample.label}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {view === 'chapters' && (
          <ChapterWorkspace
            chapters={CHAPTERS}
            activeChapterId={activeChapterId}
            onSelectChapter={setActiveChapterId}
            readSectionIds={state.readSectionIds}
            onToggleReadSection={handleToggleReadSection}
            bookmarkedIds={bookmarkedIds}
            solvedIds={solvedIds}
            onToggleBookmark={handleToggleBookmark}
            onToggleSolved={handleToggleSolved}
            onJumpToPracticeSearch={jumpToPracticeSearch}
            bookmarkedChapters={state.bookmarkedChapters}
            onToggleBookmarkChapter={handleToggleBookmarkChapter}
          />
        )}

        {view === 'practice' && (
          <PracticeHub
            chapters={CHAPTERS}
            allLibraryProblems={ALL_LIBRARY_PROBLEMS}
            generatedProblems={state.generatedProblems}
            onAddGeneratedProblems={handleAddGeneratedProblems}
            searchQuery={practiceSearch}
            onSearchQueryChange={setPracticeSearch}
            bookmarkedIds={bookmarkedIds}
            solvedIds={solvedIds}
            onToggleBookmark={handleToggleBookmark}
            onToggleSolved={handleToggleSolved}
            onOpenChapter={openChapter}
          />
        )}

        {view === 'photo' && (
          <PhotoLab
            sessions={state.photoSessions}
            onSaveSession={handleSavePhotoSession}
            bookmarkedIds={bookmarkedIds}
            solvedIds={solvedIds}
            onToggleBookmark={handleToggleBookmark}
            onToggleSolved={handleToggleSolved}
            onOpenChapter={openChapter}
          />
        )}

        {view === 'bookmarks' && (
          <BookmarksView
            chapters={CHAPTERS}
            bookmarkedProblems={state.bookmarkedProblems}
            bookmarkedChapterIds={state.bookmarkedChapters}
            readSectionIds={state.readSectionIds}
            solvedIds={solvedIds}
            bookmarkedIds={bookmarkedIds}
            onToggleBookmark={handleToggleBookmark}
            onToggleSolved={handleToggleSolved}
            onOpenChapter={openChapter}
            onResetProgress={handleResetProgress}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <p className="font-medium text-slate-700">Vectra Physics</p>
          <div className="flex items-center gap-5">
            <button onClick={() => navigate('chapters')} className="hover:text-slate-900 cursor-pointer">
              Chapters
            </button>
            <button onClick={() => navigate('practice')} className="hover:text-slate-900 cursor-pointer">
              Practice
            </button>
            <button onClick={() => navigate('photo')} className="hover:text-slate-900 cursor-pointer">
              Photo Lab
            </button>
            <button onClick={() => navigate('bookmarks')} className="hover:text-slate-900 cursor-pointer">
              Bookmarks
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
