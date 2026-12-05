import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Download,
  ExternalLink,
  Film,
  Loader2,
  Trash2,
  Upload,
  Video,
  X,
  Youtube,
} from 'lucide-react';
import type { Exercise, GifSummaryItem } from '../types/workout';
import { convertVideoToGifBlob } from '../utils/gifEncoder';
import {
  buildYouTubeSearchUrl,
  extractYouTubeVideoId,
  formatBytes,
} from '../utils/workoutLogic';

interface GuideModalProps {
  exercise: Exercise;
  gif?: GifSummaryItem;
  youtubeUrl: string;
  onClose: () => void;
  onSaveGif: (exerciseId: string, blob: Blob, fileName: string) => Promise<void>;
  onDeleteGif: (exerciseId: string) => Promise<void>;
  onSaveYouTube: (exerciseId: string, url: string) => void;
  onDeleteYouTube: (exerciseId: string) => void;
  onNotify: (message: string, variant?: 'success' | 'info' | 'warning' | 'error') => void;
}

type GuideTab = 'gif' | 'youtube';

export function GuideModal({
  exercise,
  gif,
  youtubeUrl,
  onClose,
  onSaveGif,
  onDeleteGif,
  onSaveYouTube,
  onDeleteYouTube,
  onNotify,
}: GuideModalProps) {
  const [activeTab, setActiveTab] = useState<GuideTab>('gif');

  // Video-to-GIF Converter state
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(6);
  const [startSeconds, setStartSeconds] = useState<number>(0);
  const [durationSeconds, setDurationSeconds] = useState<number>(3);
  const [fps, setFps] = useState<6 | 8 | 10>(8);
  const [outputWidth, setOutputWidth] = useState<240 | 320>(240);
  const [isConverting, setIsConverting] = useState(false);
  const [convertProgress, setConvertProgress] = useState(0);
  const [convertStage, setConvertStage] = useState('');

  // YouTube tab state
  const [urlInput, setUrlInput] = useState(youtubeUrl);
  const [urlError, setUrlError] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const gifInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  const savedVideoId = extractYouTubeVideoId(youtubeUrl);

  useEffect(() => {
    setUrlInput(youtubeUrl);
    setUrlError('');
  }, [youtubeUrl, exercise.id]);

  // Close on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isConverting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, isConverting]);

  // Revoke temporary preview video object URL on unmount/change
  useEffect(() => {
    return () => {
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
      }
    };
  }, [videoUrl]);

  const handleGifFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.type !== 'image/gif' && !file.name.toLowerCase().endsWith('.gif')) {
      onNotify('Pilih file berformat GIF (.gif).', 'error');
      return;
    }

    try {
      await onSaveGif(exercise.id, file, file.name);
      onNotify(`GIF berhasil disimpan (${formatBytes(file.size)}).`, 'success');
    } catch {
      onNotify('Gagal menyimpan file GIF ke penyimpanan lokal.', 'error');
    }
  };

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (videoUrl) URL.revokeObjectURL(videoUrl);
    const nextUrl = URL.createObjectURL(file);
    setVideoUrl(nextUrl);
    setStartSeconds(0);
    setDurationSeconds(3);
    setConvertProgress(0);
    setConvertStage('');
  };

  const handleVideoLoadedMetadata = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const dur = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : 6;
    setVideoDuration(dur);
    setStartSeconds(0);
    setDurationSeconds(Math.max(2, Math.min(6, Math.floor(dur * 2) / 2 || 2)));
  };

  const maxStart = Math.max(0, Math.floor((videoDuration - 2) * 2) / 2);

  const handleStartChange = (nextStart: number) => {
    setStartSeconds(nextStart);
    const remaining = Math.max(2, videoDuration - nextStart);
    if (durationSeconds > remaining) {
      setDurationSeconds(Math.min(6, Math.max(2, Math.floor(remaining * 2) / 2)));
    }
    if (videoRef.current) {
      videoRef.current.currentTime = nextStart;
    }
  };

  const handleConvertVideo = async () => {
    const vid = videoRef.current;
    if (!vid || isConverting) return;

    setIsConverting(true);
    setConvertProgress(2);
    setConvertStage('Menyiapkan konversi...');

    try {
      const effectiveDuration = Math.min(durationSeconds, Math.max(1, videoDuration - startSeconds));
      const blob = await convertVideoToGifBlob(vid, {
        startSeconds,
        durationSeconds: effectiveDuration,
        fps,
        width: outputWidth,
        onProgress: (pct, stage) => {
          setConvertProgress(pct);
          setConvertStage(stage);
        },
      });
      const safeName = `${exercise.id}.gif`;
      await onSaveGif(exercise.id, blob, safeName);
      onNotify(`GIF berhasil dibuat & disimpan (${formatBytes(blob.size)}).`, 'success');
      if (videoUrl) {
        URL.revokeObjectURL(videoUrl);
        setVideoUrl(null);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengonversi video ke GIF.';
      onNotify(msg, 'error');
    } finally {
      setIsConverting(false);
    }
  };

  const handleDownloadGif = () => {
    if (!gif) return;
    const link = document.createElement('a');
    link.href = gif.url;
    link.download = gif.fileName || `${exercise.id}.gif`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteGifClick = async () => {
    try {
      await onDeleteGif(exercise.id);
      onNotify('GIF lokal dihapus.', 'info');
    } catch {
      onNotify('Gagal menghapus GIF.', 'error');
    }
  };

  const handleSaveYouTubeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setUrlError('Masukkan URL YouTube atau YouTube Shorts terlebih dahulu.');
      return;
    }
    const id = extractYouTubeVideoId(trimmed);
    if (!id) {
      setUrlError('URL tidak valid. Gunakan link youtube.com/watch, youtu.be, atau youtube.com/shorts.');
      return;
    }
    setUrlError('');
    onSaveYouTube(exercise.id, trimmed);
    onNotify('Link YouTube berhasil disimpan.', 'success');
  };

  const handleDeleteYouTubeClick = () => {
    onDeleteYouTube(exercise.id);
    setUrlInput('');
    setUrlError('');
    onNotify('Link YouTube dihapus.', 'info');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isConverting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-modal-title"
        className="flex max-h-[92vh] w-full max-w-xl flex-col rounded-t-3xl sm:rounded-3xl border border-zinc-800 bg-zinc-900 text-zinc-100 shadow-2xl overflow-hidden"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800 px-5 py-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-emerald-400">{exercise.targetMuscle}</p>
            <h2
              id="guide-modal-title"
              className="mt-0.5 text-base sm:text-lg font-bold text-zinc-50 leading-snug"
            >
              {exercise.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isConverting}
            aria-label="Tutup modal panduan"
            className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-100 disabled:opacity-40 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-5 pt-3.5 pb-2">
          <div
            role="tablist"
            aria-label="Sumber media panduan"
            className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-950 p-1 border border-zinc-800/90"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'gif'}
              onClick={() => setActiveTab('gif')}
              className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'gif'
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Film className="h-4 w-4" aria-hidden="true" />
              <span>GIF Sendiri</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'youtube'}
              onClick={() => setActiveTab('youtube')}
              className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                activeTab === 'youtube'
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Youtube className="h-4 w-4" aria-hidden="true" />
              <span>YouTube</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-5">
          {activeTab === 'gif' ? (
            <div className="space-y-5">
              {/* Saved Auto-Loop GIF Preview */}
              {gif && (
                <section aria-label="Preview GIF tersimpan" className="space-y-2.5">
                  <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 flex items-center justify-center min-h-[120px] max-h-44 sm:max-h-52 p-2">
                    <img
                      src={gif.url}
                      alt={`Preview GIF ${exercise.name}`}
                      referrerPolicy="no-referrer"
                      className="max-h-40 sm:max-h-48 w-auto max-w-full object-contain rounded-lg"
                    />
                    <span className="absolute top-2 left-2 rounded-md bg-zinc-950/90 border border-emerald-500/40 px-2 py-0.5 text-[10px] font-bold tracking-wider text-emerald-400">
                      AUTO-LOOP
                    </span>
                    <span className="absolute top-2 right-2 rounded-md bg-zinc-950/90 border border-zinc-700/80 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-200 tabular-nums">
                      {formatBytes(gif.size)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleDownloadGif}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3 text-xs sm:text-sm font-semibold text-zinc-100 hover:border-emerald-500/60 hover:text-emerald-300 transition-colors cursor-pointer"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                      <span>Download GIF</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteGifClick}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-red-500/35 bg-red-950/25 px-3 text-xs sm:text-sm font-semibold text-red-300 hover:bg-red-950/50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Hapus GIF</span>
                    </button>
                  </div>
                </section>
              )}

              {/* Option A: Upload GIF File */}
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-zinc-300">
                    Opsi A — Upload File GIF
                  </h3>
                  <span className="text-[11px] text-zinc-500">Format .gif lokal</span>
                </div>
                <input
                  ref={gifInputRef}
                  type="file"
                  accept="image/gif"
                  onChange={handleGifFileChange}
                  aria-label="Upload file GIF"
                  data-testid="upload-gif-input"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => gifInputRef.current?.click()}
                  disabled={isConverting}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-700 bg-zinc-950/70 px-4 py-2.5 text-sm font-semibold text-zinc-200 hover:border-emerald-500/60 hover:text-emerald-300 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Upload className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span>{gif ? 'Ganti dengan File GIF Lain' : 'Pilih File GIF (.gif)'}</span>
                </button>
              </section>

              {/* Option B: Video / Camera to GIF Converter (100% Client-Side) */}
              <section className="space-y-3 pt-4 border-t border-zinc-800/80">
                <div>
                  <h3 className="text-xs font-semibold text-zinc-300">
                    Opsi B — Konverter Video / Rekam Kamera ke GIF Ringan
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-400">
                    100% diproses di browser (Canvas + GIF89a LZW) lalu disimpan lokal.
                  </p>
                </div>

                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleVideoFileChange}
                  aria-label="Pilih video dari galeri"
                  className="hidden"
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="video/*"
                  capture="environment"
                  onChange={handleVideoFileChange}
                  aria-label="Rekam video dengan kamera"
                  className="hidden"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    disabled={isConverting}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-700/90 bg-zinc-950 px-3.5 text-xs sm:text-sm font-semibold text-zinc-100 hover:border-emerald-500/60 hover:text-emerald-300 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Video className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>Pilih Video Galeri</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={isConverting}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-zinc-700/90 bg-zinc-950 px-3.5 text-xs sm:text-sm font-semibold text-zinc-100 hover:border-emerald-500/60 hover:text-emerald-300 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Camera className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                    <span>Rekam Kamera</span>
                  </button>
                </div>

                {videoUrl && (
                  <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3.5">
                    <video
                      ref={videoRef}
                      src={videoUrl}
                      controls
                      muted
                      playsInline
                      onLoadedMetadata={handleVideoLoadedMetadata}
                      className="max-h-56 w-full rounded-xl bg-black object-contain"
                    />

                    {/* Sliders */}
                    <div className="space-y-3">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <label htmlFor="gif-start-slider" className="text-zinc-300 font-medium">
                            Waktu Mulai
                          </label>
                          <span className="font-mono text-emerald-400 tabular-nums">
                            {startSeconds.toFixed(1)} dtk
                          </span>
                        </div>
                        <input
                          id="gif-start-slider"
                          type="range"
                          min={0}
                          max={maxStart}
                          step={0.5}
                          value={startSeconds}
                          disabled={isConverting}
                          onChange={(e) => handleStartChange(Number(e.target.value))}
                          className="w-full accent-emerald-500 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <label htmlFor="gif-duration-slider" className="text-zinc-300 font-medium">
                            Durasi GIF
                          </label>
                          <span className="font-mono text-emerald-400 tabular-nums">
                            {durationSeconds.toFixed(1)} dtk
                          </span>
                        </div>
                        <input
                          id="gif-duration-slider"
                          type="range"
                          min={2}
                          max={6}
                          step={0.5}
                          value={durationSeconds}
                          disabled={isConverting}
                          onChange={(e) => setDurationSeconds(Number(e.target.value))}
                          className="w-full accent-emerald-500 cursor-pointer"
                        />
                      </div>
                    </div>

                    {/* FPS & Width Selectors */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <span className="block text-xs font-medium text-zinc-300 mb-1.5">
                          Kecepatan Frame (FPS)
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {([6, 8, 10] as const).map((val) => (
                            <button
                              key={val}
                              type="button"
                              disabled={isConverting}
                              onClick={() => setFps(val)}
                              className={`min-h-[38px] rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer ${
                                fps === val
                                  ? 'bg-emerald-500 text-zinc-950'
                                  : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700'
                              }`}
                            >
                              {val} FPS
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-medium text-zinc-300 mb-1.5">
                          Ukuran Lebar
                        </span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {([240, 320] as const).map((val) => (
                            <button
                              key={val}
                              type="button"
                              disabled={isConverting}
                              onClick={() => setOutputWidth(val)}
                              className={`min-h-[38px] rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer ${
                                outputWidth === val
                                  ? 'bg-emerald-500 text-zinc-950'
                                  : 'bg-zinc-900 text-zinc-300 border border-zinc-800 hover:border-zinc-700'
                              }`}
                            >
                              {val}px
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {isConverting && (
                      <div className="space-y-1.5" aria-live="polite">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-zinc-300">{convertStage}</span>
                          <span className="font-mono text-emerald-400 tabular-nums">
                            {convertProgress}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-[width] duration-150"
                            style={{ width: `${convertProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleConvertVideo}
                      disabled={isConverting}
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-bold text-zinc-950 hover:bg-emerald-400 transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {isConverting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Mengonversi ke GIF...</span>
                        </>
                      ) : (
                        <span>Konversi &amp; Simpan GIF</span>
                      )}
                    </button>
                  </div>
                )}
              </section>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Responsive 16:9 YouTube Embed */}
              {savedVideoId ? (
                <div className="aspect-video w-full overflow-hidden rounded-2xl border border-zinc-800 bg-black">
                  <iframe
                    src={`https://www.youtube.com/embed/${savedVideoId}?rel=0`}
                    title={`Video panduan ${exercise.name}`}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <div className="rounded-2xl border border-zinc-800 bg-zinc-950/75 px-4 py-6 text-center">
                  <Youtube className="mx-auto h-8 w-8 text-zinc-600 mb-2" aria-hidden="true" />
                  <p className="text-sm font-medium text-zinc-300">
                    Belum ada video YouTube tersimpan
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Cari animasi teknik di YouTube lalu tempel link video atau Shorts di bawah.
                  </p>
                </div>
              )}

              {/* Red Search YouTube Animation Button */}
              <a
                href={buildYouTubeSearchUrl(exercise.name)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-500 transition-colors"
              >
                <Youtube className="h-4 w-4" aria-hidden="true" />
                <span>Cari Animasi di YouTube</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-85" aria-hidden="true" />
              </a>

              {/* Save / Delete YouTube URL Form */}
              <form onSubmit={handleSaveYouTubeSubmit} className="space-y-2.5">
                <label
                  htmlFor="youtube-url-input"
                  className="block text-xs font-semibold text-zinc-300"
                >
                  Simpan Link YouTube / YouTube Shorts
                </label>
                <input
                  id="youtube-url-input"
                  type="url"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (urlError) setUrlError('');
                  }}
                  placeholder="https://youtube.com/shorts/... atau https://youtu.be/..."
                  className="min-h-[44px] w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                />
                {urlError && (
                  <p role="alert" className="text-xs text-red-400">
                    {urlError}
                  </p>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition-colors cursor-pointer"
                  >
                    Simpan Link
                  </button>
                  {youtubeUrl && (
                    <button
                      type="button"
                      onClick={handleDeleteYouTubeClick}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-500/35 bg-red-950/25 px-3.5 text-sm font-semibold text-red-300 hover:bg-red-950/50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Always-Visible Pinned 3-Point Technique Guide at Bottom */}
        <section
          aria-label="Panduan Teknik Singkat"
          data-testid="guide-technique-footer"
          className="shrink-0 border-t border-zinc-800 bg-zinc-950/90 px-5 py-3.5 space-y-2"
        >
          <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Panduan Teknik Singkat</span>
          </h3>
          <ol className="space-y-1.5 text-xs sm:text-[13px] text-zinc-300 leading-snug">
            {exercise.tips.map((tip, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className="font-mono text-[11px] font-bold text-emerald-400 tabular-nums shrink-0 pt-0.5">
                  0{index + 1}.
                </span>
                <span>{tip}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
