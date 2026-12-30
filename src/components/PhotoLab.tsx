import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Loader2,
  Upload,
  X,
  ArrowRight,
  Clock,
} from 'lucide-react';
import {
  Difficulty,
  PhotoAnalysisMode,
  PhotoAnalysisResult,
  PhotoSession,
  PracticeProblem,
} from '../types';
import { SAMPLE_PHOTOS, SamplePhoto } from '../data/media';
import { MathText } from './MathText';
import { ProblemCard } from './ProblemCard';

interface PhotoLabProps {
  sessions: PhotoSession[];
  onSaveSession: (session: PhotoSession) => void;
  bookmarkedIds: Set<string>;
  solvedIds: Set<string>;
  onToggleBookmark: (problem: PracticeProblem) => void;
  onToggleSolved: (problemId: string) => void;
  onOpenChapter: (chapterId: string) => void;
}

function fileToBase64(file: File): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve({
        base64,
        mimeType: file.type || 'image/jpeg',
        dataUrl,
      });
    };
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

async function urlToBase64(src: string, mimeType: string): Promise<{ base64: string; dataUrl: string }> {
  const res = await fetch(src);
  if (!res.ok) throw new Error('Could not load sample physics image.');
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve({ base64, dataUrl });
    };
    reader.onerror = () => reject(new Error('Could not encode sample image.'));
    reader.readAsDataURL(blob);
  });
}

export const PhotoLab: React.FC<PhotoLabProps> = ({
  sessions,
  onSaveSession,
  bookmarkedIds,
  solvedIds,
  onToggleBookmark,
  onToggleSolved,
  onOpenChapter,
}) => {
  const [mode, setMode] = useState<PhotoAnalysisMode>('solve_and_generate');
  const [difficulty, setDifficulty] = useState<Difficulty | 'Mixed'>('Standard');
  const [focusNote, setFocusNote] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [imageLabel, setImageLabel] = useState<string>('Uploaded physics photo');
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<(PhotoAnalysisResult & { chapterId?: string }) | null>(null);

  // Camera modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
    setCameraError(null);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const openCamera = async () => {
    setCameraError(null);
    setErrorMsg(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      // Fallback to native file input with capture attribute
      fileInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
      });
      streamRef.current = stream;
      setCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError('Camera access was blocked or unavailable. Upload an image file instead.');
      setCameraOpen(false);
      setErrorMsg('Camera access was unavailable. You can upload a photo directly or try one of the sample sheets below.');
    }
  };

  const captureSnapshot = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    setPreviewUrl(dataUrl);
    setImageBase64(dataUrl.split(',')[1]);
    setImageMime('image/jpeg');
    setImageLabel(`Camera capture · ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
    setActiveResult(null);
    setErrorMsg(null);
    stopCamera();
  };

  const handleFile = async (file: File) => {
    setErrorMsg(null);
    if (!/^image\/(jpeg|jpg|png|webp)$/i.test(file.type)) {
      setErrorMsg('Please select a JPEG, PNG, or WebP photo.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Image exceeds 10 MB. Please upload a smaller photo.');
      return;
    }
    try {
      const encoded = await fileToBase64(file);
      setPreviewUrl(encoded.dataUrl);
      setImageBase64(encoded.base64);
      setImageMime(encoded.mimeType);
      setImageLabel(file.name.replace(/\.[^.]+$/, ''));
      setActiveResult(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load image.');
    }
  };

  const handlePickSample = async (sample: SamplePhoto) => {
    setErrorMsg(null);
    try {
      const encoded = await urlToBase64(sample.src, sample.mimeType);
      setPreviewUrl(sample.src);
      setImageBase64(encoded.base64);
      setImageMime(sample.mimeType);
      setImageLabel(sample.label);
      setActiveResult(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not load sample image.');
    }
  };

  const handleAnalyze = async () => {
    if (!imageBase64) {
      setErrorMsg('Upload, capture, or select a sample physics photo first.');
      return;
    }
    setErrorMsg(null);
    setIsAnalyzing(true);
    try {
      const res = await fetch('/api/physics/analyze-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType: imageMime,
          mode,
          difficulty,
          focus: focusNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not analyze this physics photo.');
      }
      setActiveResult(data);
      // Persist lightweight session (avoid storing huge base64 for user uploads if > 400KB)
      const safePreview =
        previewUrl && (previewUrl.startsWith('/src/') || previewUrl.length < 250_000)
          ? previewUrl
          : '';
      onSaveSession({
        id: `ps-${Date.now()}`,
        timestamp: new Date().toISOString(),
        mode,
        previewUrl: safePreview,
        label: data.detectedTopic || imageLabel,
        result: data,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Photo analysis failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const clearSelectedPhoto = () => {
    setPreviewUrl(null);
    setImageBase64(null);
    setActiveResult(null);
    setErrorMsg(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-8 lg:py-10 space-y-8">
      <header className="max-w-3xl space-y-2">
        <p className="text-xs font-medium text-[#1D4ED8]">Photo Lab</p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight text-balance">
          Solve and generate problems from a photo
        </h1>
        <p className="text-[15px] text-slate-600 leading-relaxed">
          Upload a snapshot of a textbook question, circuit schematic, whiteboard sketch, or handwritten notes. Get a verified step-by-step derivation plus fresh practice problems built from the exact diagram.
        </p>
      </header>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Upload / Capture Zone */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFile(f);
            }}
            className="hidden"
          />

          {previewUrl ? (
            <div className="space-y-3">
              <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-100 aspect-[4/3]">
                <img
                  src={previewUrl}
                  alt={imageLabel}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain bg-slate-900/5"
                />
                <button
                  onClick={clearSelectedPhoto}
                  title="Remove photo"
                  className="absolute top-3 right-3 p-2 rounded-lg bg-white/95 text-slate-700 border border-slate-200 hover:bg-slate-50 cursor-pointer shadow-xs"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span className="font-medium truncate">{imageLabel}</span>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="text-[#1D4ED8] hover:underline font-medium cursor-pointer whitespace-nowrap ml-3"
                >
                  Replace photo
                </button>
              </div>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const f = e.dataTransfer.files?.[0];
                if (f) handleFile(f);
              }}
              className={`flex-1 min-h-[280px] rounded-lg border border-dashed flex flex-col items-center justify-center text-center p-8 transition-colors ${
                isDragging
                  ? 'border-[#1D4ED8] bg-[#1D4ED8]/5'
                  : 'border-slate-300 bg-[#F8F9FB]'
              }`}
            >
              <Upload className="w-7 h-7 text-slate-400 mb-3" />
              <p className="text-sm font-semibold text-slate-800">
                Drop a physics photo here
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Supports handwritten problems, printed textbook pages, circuit diagrams, and whiteboard notes (JPEG, PNG, WebP up to 10 MB).
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Upload image
                </button>
                <button
                  type="button"
                  onClick={openCamera}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Use camera
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Options & Analyze Control Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div>
              <p className="text-xs font-medium text-slate-600 mb-2">Analysis mode</p>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('solve_and_generate')}
                  className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    mode === 'solve_and_generate'
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/5'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900">
                    Solve &amp; generate similar
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Step-by-step worked solution for the photo plus 3 similar practice problems.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('notes_to_problems')}
                  className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    mode === 'notes_to_problems'
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/5'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="text-sm font-semibold text-slate-900">
                    Generate problems from notes
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Read textbook theory or formula notes and create 4 custom exam questions.
                  </p>
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-600 mb-1.5">
                Difficulty of generated problems
              </p>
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
              <label htmlFor="focus-note" className="block text-xs font-medium text-slate-600 mb-1.5">
                Optional instruction
              </label>
              <input
                id="focus-note"
                type="text"
                value={focusNote}
                onChange={(e) => setFocusNote(e.target.value)}
                placeholder="e.g. Check my handwritten work, or include a harder MCQ..."
                className="w-full px-3.5 py-2 text-sm bg-[#F8F9FB] border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>

            {errorMsg && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleAnalyze}
            disabled={isAnalyzing || !imageBase64}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing photo &amp; drafting problems...
              </>
            ) : mode === 'solve_and_generate' ? (
              'Solve & generate problems'
            ) : (
              'Generate problems from notes'
            )}
          </button>
        </div>
      </div>

      {/* Live Sample Physics Photos to Try */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-sans text-xs font-semibold text-slate-500">
            Try a sample physics photo
          </h2>
          <span className="text-xs text-slate-400">Click any sheet to load it</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SAMPLE_PHOTOS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => handlePickSample(sample)}
              className="group text-left bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-[#1D4ED8]/50 transition-colors cursor-pointer"
            >
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                <img
                  src={sample.src}
                  alt={sample.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-4">
                <p className="text-xs text-slate-500 mb-1">{sample.chapterHint}</p>
                <p className="text-sm font-semibold text-slate-900">{sample.label}</p>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{sample.description}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Analysis Result View */}
      {activeResult && (
        <section className="space-y-6 pt-4 border-t border-slate-200">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500 mb-1">
                  {activeResult.detectedChapter}
                </p>
                <h2 className="font-editorial text-2xl font-semibold text-slate-900">
                  {activeResult.detectedTopic}
                </h2>
              </div>

              {activeResult.chapterId && (
                <button
                  onClick={() => onOpenChapter(activeResult.chapterId!)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E3A8A] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Open chapter theory
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="p-4 rounded-lg bg-[#F8F9FB] border border-slate-200">
              <p className="text-xs font-medium text-slate-500 mb-1.5">Extracted from photo</p>
              <p className="text-sm text-slate-800 leading-relaxed">
                <MathText text={activeResult.extractedText} />
              </p>
            </div>

            {activeResult.identifiedVariables.length > 0 && (
              <div>
                <p className="text-xs font-medium text-slate-500 mb-2">
                  Identified quantities &amp; formulas
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-slate-800">
                  {activeResult.identifiedVariables.map((v, idx) => (
                    <React.Fragment key={idx}>
                      <span>
                        <MathText text={v} />
                      </span>
                      {idx < activeResult.identifiedVariables.length - 1 && (
                        <span className="text-slate-300" aria-hidden="true">
                          |
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {activeResult.workedSolution && (
              <div className="pt-4 border-t border-slate-200 space-y-4">
                <div>
                  <h3 className="font-editorial text-xl font-semibold text-slate-900">
                    Worked Solution
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    <MathText text={activeResult.workedSolution.approach} />
                  </p>
                </div>

                <ol className="space-y-2.5 text-[15px] text-slate-800 leading-relaxed list-decimal list-inside">
                  {activeResult.workedSolution.steps.map((step, i) => (
                    <li key={i} className="pl-1">
                      <MathText text={step} />
                    </li>
                  ))}
                </ol>

                <div className="p-4 rounded-lg bg-[#F8F9FB] border border-slate-200 flex flex-wrap items-baseline justify-between gap-4">
                  <span className="text-xs font-medium text-slate-500">Final Answer</span>
                  <span className="text-base font-semibold text-slate-900">
                    <MathText text={activeResult.workedSolution.finalAnswer} />
                  </span>
                </div>

                {activeResult.workedSolution.commonMistake && (
                  <div className="p-4 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-sm text-slate-800">
                    <span className="font-semibold text-[#92400E]">Watch out: </span>
                    <MathText text={activeResult.workedSolution.commonMistake} />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Generated Problems Based on Photo */}
          {activeResult.generatedProblems.length > 0 && (
            <div className="space-y-4">
              <div>
                <h3 className="font-editorial text-2xl font-semibold text-slate-900">
                  Practice Problems From This Photo
                </h3>
                <p className="text-sm text-slate-600 mt-0.5">
                  Attempt each question below, then expand the hint or full worked derivation.
                </p>
              </div>
              {activeResult.generatedProblems.map((problem, idx) => (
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
          )}
        </section>
      )}

      {/* Recent Photo Sessions */}
      {sessions.length > 0 && (
        <section className="pt-6 border-t border-slate-200 space-y-3">
          <h2 className="font-sans text-xs font-semibold text-slate-500 inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" /> Recent photo sessions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {sessions.slice(0, 6).map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setActiveResult(s.result);
                  if (s.previewUrl) setPreviewUrl(s.previewUrl);
                  setImageLabel(s.label);
                  window.scrollTo({ top: 480, behavior: 'smooth' });
                }}
                className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-slate-300 transition-colors cursor-pointer"
              >
                <p className="text-xs text-slate-500">
                  {s.result.detectedChapter} · {s.result.generatedProblems.length} problems
                </p>
                <p className="text-sm font-semibold text-slate-900 mt-1 truncate">{s.label}</p>
                <p className="text-[11px] text-slate-400 mt-1 font-mono">
                  {new Date(s.timestamp).toLocaleDateString()}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Camera Capture Modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-xl overflow-hidden shadow-xl">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900">Capture physics problem</p>
              <button
                onClick={stopCamera}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-black aspect-[4/3] flex items-center justify-center">
              <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            </div>
            {cameraError && (
              <p className="px-5 py-2 text-xs text-[#991B1B] bg-[#FEF2F2]">{cameraError}</p>
            )}
            <div className="px-5 py-4 flex items-center justify-end gap-3 bg-[#F8F9FB]">
              <button
                onClick={stopCamera}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={captureSnapshot}
                className="px-5 py-2 text-xs font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] cursor-pointer"
              >
                Take photo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
