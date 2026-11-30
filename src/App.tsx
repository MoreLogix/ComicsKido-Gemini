/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { 
  BookOpen, 
  Sparkles, 
  Camera, 
  Layout, 
  Languages, 
  ArrowRight, 
  ArrowLeft,
  Volume2,
  VolumeX,
  Printer,
  Loader2,
  Download,
  Share2,
  RotateCcw,
  Palette,
  AlertCircle,
  Upload,
  Image as ImageIcon,
  Play,
  Pause,
  Bookmark,
  Trash2,
  CheckCircle2,
  Heart,
  Terminal,
  BarChart2,
  Dices
} from 'lucide-react';
import { cn } from './lib/utils';
import { Language, PanelLayout, ComicStory, CharacterCasting, Panel, ArtStyle, VoicePersona, VoiceGender } from './types';
import { decomposeStory, generatePanelImage, generateCharacterImage, describePhotoLikeness, translateToEnglishIfNeeded, ImageEngine, getActiveImageEngine, setActiveImageEngine, getActiveHfSubModel, setActiveHfSubModel, HuggingFaceSubModel, GeminiImageSubModel, getActiveGeminiSubModel, setActiveGeminiSubModel, PollinationsSubModel, getActivePollinationsSubModel, setActivePollinationsSubModel, getAutoFallbackEnabled, setAutoFallbackEnabled, StoryEngine, GeminiStorySubModel, HfStorySubModel, getActiveStoryEngine, setActiveStoryEngine, getActiveGeminiStorySubModel, setActiveGeminiStorySubModel, getActiveHfStorySubModel, setActiveHfStorySubModel, subscribeEngineSettings } from './services/gemini';
import { IMAGE_MODELS } from './config/models';
import { speak, stopSpeaking, previewVoicePersona } from './lib/voice';
import { exportToPdf } from './lib/pdf';
import { exportElementAsPng, downloadAllPanelsAsZip } from './lib/export';
import { translations } from './translations';
import { CameraCapture } from './components/CameraCapture';
import { TerminalLogsModal } from './components/TerminalLogsModal';
import { ModelReportModal } from './components/ModelReportModal';
import { StandaloneLogConsole } from './components/StandaloneLogConsole';
import { PerchanceModal } from './components/PerchanceModal';
import { AboutModal } from './components/AboutModal';
import { attachUiActionLogging, logFlow } from './services/flowLogger';
import { logger } from './services/logger';
import { 
  getStoredLibrary, 
  saveStoryToDB, 
  deleteStoryFromDB, 
  clearEntireLibraryFromDB, 
  calculateStorageUsage 
} from './lib/db';

type Step = 'landing' | 'story' | 'casting' | 'layout' | 'generating' | 'reader';

const VERSION_NUMBER = 'v1.0107';
const BUILD_NUMBER = '1.0107';
const SESSION_STORAGE_KEY = 'comicskido_last_story';

type SavedSession = {
  storyText?: string;
  characters?: CharacterCasting[];
  layout?: PanelLayout;
  artStyle?: ArtStyle;
  voicePersona?: VoicePersona;
  voiceGender?: VoiceGender;
  photoPool?: string[];
  language?: Language;
  enableAnimations?: boolean;
  accentColor?: string;
  step?: Step;
  comic?: ComicStory | null;
  totalTokens?: number;
  aiStats?: any;
  activePanel?: number;
};

function readSavedSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    return data && typeof data === 'object' ? data : null;
  } catch {
    return null;
  }
}

function resolveRestoredStep(step: Step | undefined): Step {
  if (!step || step === 'landing') return 'landing';
  // Don't restore into a stuck generating spinner after a reload
  if (step === 'generating') return 'layout';
  return step;
}

function stripHeavyPanelData(value: string | undefined): string | undefined {
  if (!value) return value;
  // Drop large panel base64 payloads from localStorage (panels are stored in IndexedDB)
  if (value.startsWith('data:')) return undefined;
  return value;
}

function keepAvatarImageData(value: string | undefined): string | undefined {
  if (!value) return value;
  // Keep remote URLs and compressed 380px character photos/avatars (typically ~20-50KB) so avatars are never forgotten
  if (value.startsWith('data:') && value.length > 450_000) return undefined;
  return value;
}

function slimSessionForStorage(state: {
  storyText: string;
  characters: CharacterCasting[];
  layout: PanelLayout;
  artStyle: ArtStyle;
  voicePersona: VoicePersona;
  voiceGender?: VoiceGender;
  photoPool: string[];
  language: Language;
  enableAnimations: boolean;
  accentColor: string;
  step: Step;
  comic: ComicStory | null;
  totalTokens: number;
  aiStats: any;
  activePanel: number;
}) {
  return {
    ...state,
    // Keep compressed character photos and drawn avatars in session storage so they are never forgotten
    photoPool: (state.photoPool || [])
      .map(keepAvatarImageData)
      .filter((u): u is string => !!u)
      .slice(0, 16),
    characters: (state.characters || []).map((c) => ({
      ...c,
      photoUrls: (c.photoUrls || [])
        .map(keepAvatarImageData)
        .filter((u): u is string => !!u),
      drawnPortraitUrl: keepAvatarImageData(c.drawnPortraitUrl),
    })),
    comic: state.comic
      ? {
          ...state.comic,
          panels: (state.comic.panels || []).map((p) => ({
            ...p,
            // Keep panel text/layout; full panel images live in IndexedDB
            imageUrl: stripHeavyPanelData(p.imageUrl) || '',
          })),
          characters: (state.comic.characters || []).map((c) => ({
            ...c,
            photoUrls: (c.photoUrls || [])
              .map(keepAvatarImageData)
              .filter((u): u is string => !!u),
            drawnPortraitUrl: keepAvatarImageData(c.drawnPortraitUrl),
          })),
        }
      : null,
  };
}

export default function App() {
  const [isStandaloneLogsView, setIsStandaloneLogsView] = useState(() => {
    return window.location.search.includes('view=logs') || window.location.pathname === '/logs';
  });

  useEffect(() => {
    const handlePopState = () => {
      setIsStandaloneLogsView(window.location.search.includes('view=logs') || window.location.pathname === '/logs');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [step, setStep] = useState<Step>(() => resolveRestoredStep(readSavedSession()?.step));
  const stepRef = useRef<Step>(step);
  const sessionHydratedRef = useRef(true); // session fields hydrate synchronously from localStorage
  useEffect(() => {
    stepRef.current = step;
  }, [step]);

  // Record every UI click / control change + step transitions in Live Terminal (category: UI)
  useEffect(() => {
    return attachUiActionLogging(() => stepRef.current);
  }, []);

  const prevStepLoggedRef = useRef<Step | null>(null);
  useEffect(() => {
    // Skip duplicate StrictMode remount logs for the same step
    if (prevStepLoggedRef.current === step) return;
    prevStepLoggedRef.current = step;
    logFlow(`Flow → ${step}`, `User is now on the "${step}" screen`);
  }, [step]);

  const [imageEngine, setImageEngineState] = useState<ImageEngine>(() => getActiveImageEngine());
  const [hfSubModel, setHfSubModelState] = useState<HuggingFaceSubModel>(() => getActiveHfSubModel());
  const [geminiSubModel, setGeminiSubModelState] = useState<GeminiImageSubModel>(() => getActiveGeminiSubModel());
  const [pollinationsSubModel, setPollinationsSubModelState] = useState<PollinationsSubModel>(() => getActivePollinationsSubModel());
  const [autoFallback, setAutoFallbackState] = useState<boolean>(() => getAutoFallbackEnabled());

  const [storyEngine, setStoryEngineState] = useState<StoryEngine>(() => getActiveStoryEngine());
  const [geminiStorySubModel, setGeminiStorySubModelState] = useState<GeminiStorySubModel>(() => getActiveGeminiStorySubModel());
  const [hfStorySubModel, setHfStorySubModelState] = useState<HfStorySubModel>(() => getActiveHfStorySubModel());

  // Keep main toolbar engines in sync with WinAdmin / Live Terminal controls
  useEffect(() => {
    return subscribeEngineSettings((settings) => {
      setImageEngineState(settings.imageEngine);
      setHfSubModelState(settings.hfSubModel);
      setGeminiSubModelState(settings.geminiSubModel);
      setPollinationsSubModelState(settings.pollinationsSubModel);
      setAutoFallbackState(settings.autoFallback);
      setStoryEngineState(settings.storyEngine);
      setGeminiStorySubModelState(settings.geminiStorySubModel);
      setHfStorySubModelState(settings.hfStorySubModel);
      setAiStats(prev => ({
        ...prev,
        imageModelName:
          settings.imageEngine === 'huggingface'
            ? `hf-${settings.hfSubModel}`
            : settings.imageEngine === 'pollinations'
            ? `pollinations-${settings.pollinationsSubModel}`
            : settings.geminiSubModel,
        textModelName:
          settings.storyEngine === 'huggingface'
            ? `hf-${settings.hfStorySubModel}`
            : settings.geminiStorySubModel,
      }));
    });
  }, []);

  const handleSetAutoFallback = (enabled: boolean) => {
    setAutoFallbackState(enabled);
    setAutoFallbackEnabled(enabled);
    logFlow(`Auto-fallback ${enabled ? 'ON' : 'OFF'}`, `Image engine auto-fallback preference changed`);
  };

  const handleSetImageEngine = (engine: ImageEngine) => {
    setImageEngineState(engine);
    setActiveImageEngine(engine);
    logFlow(`Image engine → ${engine}`, `Active image creation engine switched to ${engine}`);
    setAiStats(prev => ({
      ...prev,
      imageModelName: engine === 'huggingface' ? `hf-${hfSubModel}` : engine === 'pollinations' ? `pollinations-${pollinationsSubModel}` : geminiSubModel
    }));
  };

  const handleSetHfSubModel = (model: HuggingFaceSubModel) => {
    setHfSubModelState(model);
    setActiveHfSubModel(model);
    setAiStats(prev => ({
      ...prev,
      imageModelName: `hf-${model}`
    }));
  };

  const handleSetGeminiSubModel = (model: GeminiImageSubModel) => {
    setGeminiSubModelState(model);
    setActiveGeminiSubModel(model);
    setAiStats(prev => ({
      ...prev,
      imageModelName: model
    }));
  };

  const handleSetPollinationsSubModel = (model: PollinationsSubModel) => {
    setPollinationsSubModelState(model);
    setActivePollinationsSubModel(model);
    setAiStats(prev => ({
      ...prev,
      imageModelName: `pollinations-${model}`
    }));
  };

  const handleSetStoryEngine = (engine: StoryEngine) => {
    setStoryEngineState(engine);
    setActiveStoryEngine(engine);
    logFlow(`Story engine → ${engine}`, `Story decomposition engine switched to ${engine}`);
    setAiStats(prev => ({
      ...prev,
      textModelName: engine === 'huggingface' ? `hf-${hfStorySubModel}` : geminiStorySubModel
    }));
  };

  const handleSetGeminiStorySubModel = (model: GeminiStorySubModel) => {
    setGeminiStorySubModelState(model);
    setActiveGeminiStorySubModel(model);
    setAiStats(prev => ({
      ...prev,
      textModelName: model
    }));
  };

  const handleSetHfStorySubModel = (model: HfStorySubModel) => {
    setHfStorySubModelState(model);
    setActiveHfStorySubModel(model);
    setAiStats(prev => ({
      ...prev,
      textModelName: `hf-${model}`
    }));
  };

  const initialSession = useRef<SavedSession | null>(readSavedSession()).current;

  const [enableAnimations, setEnableAnimations] = useState(
    initialSession?.enableAnimations !== undefined ? initialSession.enableAnimations : true
  );
  const [accentColor, setAccentColor] = useState(initialSession?.accentColor || '#FF6321');
  const [language, setLanguage] = useState<Language>(initialSession?.language || 'en');
  const isRTL = language === 'he';
  const [storyText, setStoryText] = useState(initialSession?.storyText || '');
  const [photoPool, setPhotoPool] = useState<string[]>(
    initialSession?.photoPool?.length
      ? initialSession.photoPool
      : [
          'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=300&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1485546246426-74dc88dec4d9?w=300&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1516627145497-ae6968895b74?w=300&auto=format&fit=crop&q=80',
          'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=300&auto=format&fit=crop&q=80',
        ]
  );
  const [characters, setCharacters] = useState<CharacterCasting[]>(
    initialSession?.characters?.length
      ? initialSession.characters
      : [
          {
            role: 'protagonist',
            name: '',
            photoUrls: [],
            description: 'A brave adventurous spirit.'
          }
        ]
  );
  const [layout, setLayout] = useState<PanelLayout>(initialSession?.layout || 4);
  const [artStyle, setArtStyle] = useState<ArtStyle>(initialSession?.artStyle || 'vibrant');
  const [voicePersona, setVoicePersona] = useState<VoicePersona>(initialSession?.voicePersona || 'storyteller');
  const [voiceGender, setVoiceGender] = useState<VoiceGender>(initialSession?.voiceGender || 'male');
  const [comic, setComic] = useState<ComicStory | null>(initialSession?.comic || null);
  const [totalTokens, setTotalTokens] = useState(initialSession?.totalTokens || 0);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [showTerminalLogs, setShowTerminalLogs] = useState(false);
  const [showModelReportModal, setShowModelReportModal] = useState(false);
  const [showPerchanceModal, setShowPerchanceModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);
  const [aiStats, setAiStats] = useState(() => initialSession?.aiStats || {
    textPromptTokens: 0,
    textCompletionTokens: 0,
    textCalls: 0,
    imageCalls: 0,
    characterCalls: 0,
    textModelName: 'gemini-3.5-flash',
    imageModelName: 'gemini-2.5-flash-image',
    lastApiResponseTimeMs: 0,
    lastApiStatus: 'Ready / Idle'
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [activePanel, setActivePanel] = useState(initialSession?.activePanel || 0);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [generationProgress, setGenerationProgress] = useState(0);
  const [quotaCountdown, setQuotaCountdown] = useState<number | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState<number | null>(null);
  const [cooldownTotal, setCooldownTotal] = useState<number | null>(null);

  // Bind beautiful real-time background self-healing rate limit handler
  useEffect(() => {
    const handleTick = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      setCooldownSeconds(detail.secondsRemaining);
      setCooldownTotal(detail.totalSeconds);
    };
    const handleEnd = () => {
      setCooldownSeconds(null);
      setCooldownTotal(null);
    };

    window.addEventListener('gemini-cooldown-tick', handleTick);
    window.addEventListener('gemini-cooldown-end', handleEnd);

    return () => {
      window.removeEventListener('gemini-cooldown-tick', handleTick);
      window.removeEventListener('gemini-cooldown-end', handleEnd);
    };
  }, []);

  // Auto-retry trigger on quota/rate-limits cooldown
  useEffect(() => {
    if (quotaCountdown === null) return;
    if (quotaCountdown <= 0) {
      setQuotaCountdown(null);
      setGenerationError(null);
      startGeneration();
      return;
    }
    const t = setTimeout(() => {
      setQuotaCountdown(prev => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => clearTimeout(t);
  }, [quotaCountdown]);
  const SESSION_CREDIT = 100000; // 100k tokens per session as a "virtual limit"

  // PDF and Print configurations
  const [printSize, setPrintSize] = useState<'A4' | 'A5' | 'A6'>('A4'); // A6 is "half A5"
  const [printOrientation, setPrintOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [printLayout, setPrintLayout] = useState<'one-per-page' | 'grid'>('one-per-page');
  const [showExportPanel, setShowExportPanel] = useState(false);
  const [showCastPanel, setShowCastPanel] = useState(false);
  const [isReaderToolbarExpanded, setIsReaderToolbarExpanded] = useState(false);
  const [zoomedBoardUrl, setZoomedBoardUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const comicCardRef = useRef<HTMLDivElement>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const [editingCharIndex, setEditingCharIndex] = useState<number | null>(0);
  const [showCamera, setShowCamera] = useState(false);

  // Tablet & Touchscreen Swipe gesture navigation for comic reader
  const handleReaderTouchStart = (e: React.TouchEvent) => {
    if (e.touches && e.touches.length === 1) {
      touchStartXRef.current = e.touches[0].clientX;
      touchStartYRef.current = e.touches[0].clientY;
    }
  };

  const handleReaderTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null || !comic?.panels) return;
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const deltaX = touchEndX - touchStartXRef.current;
    const deltaY = touchEndY - touchStartYRef.current;

    touchStartXRef.current = null;
    touchStartYRef.current = null;

    // Trigger page flip when swipe is predominantly horizontal (>45px)
    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
      if (deltaX < 0) {
        // Swipe Left: Next in LTR, Prev in RTL
        if (isRTL) {
          if (activePanel > 0) {
            if (isAutoplay) setIsAutoplay(false);
            setActivePanel(p => Math.max(0, p - 1));
          }
        } else {
          if (activePanel < comic.panels.length - 1) {
            if (isAutoplay) setIsAutoplay(false);
            setActivePanel(p => Math.min(comic.panels.length - 1, p + 1));
          }
        }
      } else {
        // Swipe Right: Prev in LTR, Next in RTL
        if (isRTL) {
          if (activePanel < comic.panels.length - 1) {
            if (isAutoplay) setIsAutoplay(false);
            setActivePanel(p => Math.min(comic.panels.length - 1, p + 1));
          }
        } else {
          if (activePanel > 0) {
            if (isAutoplay) setIsAutoplay(false);
            setActivePanel(p => Math.max(0, p - 1));
          }
        }
      }
    }
  };

  // Helper to scale down images so they are lightweight (max 380px) and fast for processing
  const shrinkImage = (dataUrl: string, maxDim = 380): Promise<string> => {
    return new Promise((resolve) => {
      let settled = false;
      const done = (url: string) => {
        if (!settled) {
          settled = true;
          resolve(url);
        }
      };
      const timer = setTimeout(() => done(dataUrl), 2000);
      const img = new Image();
      img.onload = () => {
        clearTimeout(timer);
        try {
          const canvas = document.createElement('canvas');
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, w, h);
            done(canvas.toDataURL('image/jpeg', 0.8));
          } else {
            done(dataUrl);
          }
        } catch {
          done(dataUrl);
        }
      };
      img.onerror = () => {
        clearTimeout(timer);
        done(dataUrl);
      };
      img.src = dataUrl;
    });
  };

  // Instant (<50ms) Canvas Comic-Book Stylizer for immediate character avatars from photos
  const stylizePhotoAsComicAvatar = (photoUrl: string, style: ArtStyle = artStyle): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const size = 360;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(photoUrl);
            return;
          }

          // Center-crop square
          const minSide = Math.min(img.width, img.height);
          const sx = Math.floor((img.width - minSide) / 2);
          const sy = Math.floor((img.height - minSide) / 2);

          // Apply style-aware filter before drawing
          if (style === 'noir' || style === 'manga' || style === 'sketched') {
            ctx.filter = 'grayscale(100%) contrast(180%) brightness(105%)';
          } else if (style === 'colorful' || style === 'marvel' || style === 'dc') {
            ctx.filter = 'saturate(185%) contrast(135%) brightness(105%)';
          } else if (style === 'watercolor') {
            ctx.filter = 'saturate(145%) contrast(115%) brightness(106%)';
          } else {
            ctx.filter = 'saturate(165%) contrast(130%) brightness(104%)';
          }
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          ctx.filter = 'none';

          // Posterize + Sobel comic ink edge detection
          const imgData = ctx.getImageData(0, 0, size, size);
          const data = imgData.data;
          const copy = new Uint8ClampedArray(data);
          const isMonochrome = style === 'noir' || style === 'manga' || style === 'sketched';
          const levels = isMonochrome ? 4 : style === 'watercolor' ? 10 : 6;
          const step = 255 / (levels - 1);

          for (let y = 1; y < size - 1; y++) {
            for (let x = 1; x < size - 1; x++) {
              const idx = (y * size + x) * 4;
              // Sobel horizontal & vertical luminance gradient for comic ink outlines
              const lum = (px: number, py: number) => {
                const i = (py * size + px) * 4;
                return 0.299 * copy[i] + 0.587 * copy[i + 1] + 0.114 * copy[i + 2];
              };
              const gx =
                -lum(x - 1, y - 1) + lum(x + 1, y - 1) +
                -2 * lum(x - 1, y) + 2 * lum(x + 1, y) +
                -lum(x - 1, y + 1) + lum(x + 1, y + 1);
              const gy =
                -lum(x - 1, y - 1) - 2 * lum(x, y - 1) - lum(x + 1, y - 1) +
                lum(x - 1, y + 1) + 2 * lum(x, y + 1) + lum(x + 1, y + 1);
              const edge = Math.sqrt(gx * gx + gy * gy);

              if (edge > 105) {
                // Crisp comic ink outline
                data[idx] = 18;
                data[idx + 1] = 18;
                data[idx + 2] = 22;
              } else if (isMonochrome) {
                const grayVal = Math.round(0.299 * copy[idx] + 0.587 * copy[idx + 1] + 0.114 * copy[idx + 2]);
                let posterizedGray = Math.round(Math.round(grayVal / step) * step);
                // Apply manga screentone dot texture to midtones
                if (style === 'manga' && grayVal > 60 && grayVal < 195 && (x + y) % 3 === 0) {
                  posterizedGray = Math.max(0, posterizedGray - 45);
                }
                data[idx] = posterizedGray;
                data[idx + 1] = posterizedGray;
                data[idx + 2] = posterizedGray;
              } else {
                // Posterized comic color bands
                data[idx] = Math.round(Math.round(copy[idx] / step) * step);
                data[idx + 1] = Math.round(Math.round(copy[idx + 1] / step) * step);
                data[idx + 2] = Math.round(Math.round(copy[idx + 2] / step) * step);
              }
            }
          }
          ctx.putImageData(imgData, 0, 0);

          // Comic book frame border
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = 10;
          ctx.strokeRect(5, 5, size - 10, size - 10);

          resolve(canvas.toDataURL('image/jpeg', 0.86));
        } catch (_) {
          resolve(photoUrl);
        }
      };
      img.onerror = () => resolve(photoUrl);
      img.src = photoUrl;
    });
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const rawPhoto = reader.result as string;
        try {
          const shrunkenPhoto = await shrinkImage(rawPhoto);
          setPhotoPool(prev => {
            if (prev.includes(shrunkenPhoto)) return prev;
            return [...prev, shrunkenPhoto];
          });
          if (editingCharIndex !== null) {
            togglePhotoForCharacter(editingCharIndex, shrunkenPhoto);
          }
        } catch (err) {
          console.error("Error shrinking photo", err);
          setPhotoPool(prev => [...prev, rawPhoto]);
          if (editingCharIndex !== null) {
            togglePhotoForCharacter(editingCharIndex, rawPhoto);
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCameraCapture = async (imageDataUrl: string) => {
    try {
      const shrunkenPhoto = await shrinkImage(imageDataUrl);
      setPhotoPool(prev => {
        if (prev.includes(shrunkenPhoto)) return prev;
        return [...prev, shrunkenPhoto];
      });
      if (editingCharIndex !== null) {
        togglePhotoForCharacter(editingCharIndex, shrunkenPhoto);
      }
    } catch (err) {
      console.error("Error shrinking camera shot", err);
      setPhotoPool(prev => [...prev, imageDataUrl]);
      if (editingCharIndex !== null) {
        togglePhotoForCharacter(editingCharIndex, imageDataUrl);
      }
    }
    setShowCamera(false);
  };

  const t = translations[language];

  const togglePhotoForCharacter = (charIndex: number, photoUrl: string) => {
    setCharacters(prev => {
      const n = [...prev];
      const currentUrls = n[charIndex].photoUrls || [];
      if (currentUrls.includes(photoUrl) && currentUrls[0] === photoUrl && currentUrls.length === 1) {
        // Clicking the active photo again deselects it
        n[charIndex] = {
          ...n[charIndex],
          photoUrls: [],
          drawnPortraitUrl: undefined,
        };
      } else {
        // Single primary reference photo — immediately generate a fast comic avatar (<50ms) so the user never waits
        n[charIndex] = {
          ...n[charIndex],
          photoUrls: [photoUrl],
          drawnPortraitUrl: photoUrl,
        };
        stylizePhotoAsComicAvatar(photoUrl, artStyle).then((comicAvatarUrl) => {
          setCharacters(curr =>
            curr.map((c, idx) =>
              idx === charIndex && c.photoUrls?.[0] === photoUrl
                ? { ...c, drawnPortraitUrl: comicAvatarUrl }
                : c
            )
          );
        });
      }
      return n;
    });
  };

  const addCharacter = () => {
    setCharacters(prev => [
      ...prev,
      {
        role: 'helper',
        name: '',
        photoUrls: [],
        description: 'A loyal companion.'
      }
    ]);
    setEditingCharIndex(characters.length);
  };

  const removeCharacter = (index: number) => {
    if (characters.length <= 1) return;
    setCharacters(prev => prev.filter((_, i) => i !== index));
    setEditingCharIndex(0);
  };

  const [isMuted, setIsMuted] = useState(false);
  const [savedStories, setSavedStories] = useState<ComicStory[]>([]);
  const [isAutoplay, setIsAutoplay] = useState(false);
  const [saveToast, setSaveToast] = useState({ show: false, message: '' });
  const [storageUsage, setStorageUsage] = useState({ usedMB: '0.00', percent: 0 });
  const isAutoplayRef = useRef(isAutoplay);

  const [isDrawnPortraitGenerating, setIsDrawnPortraitGenerating] = useState(false);

  const drawInstantComicAvatarOnDemand = async (charIndex: number | null) => {
    if (charIndex === null || !characters[charIndex]) return;
    const char = characters[charIndex];
    const sourcePhoto = char.photoUrls?.[0];
    if (!sourcePhoto) return;
    const stylizedUrl = await stylizePhotoAsComicAvatar(sourcePhoto, artStyle);
    setCharacters(prev => {
      const updatedChars = prev.map((c, idx) =>
        idx === charIndex ? { ...c, drawnPortraitUrl: stylizedUrl } : c
      );
      setComic(prevComic => {
        if (!prevComic) return null;
        const nextComic = { ...prevComic, characters: updatedChars };
        saveStoryToDB({ ...nextComic, savedAt: Date.now() } as any)
          .then(() => getStoredLibrary())
          .then(setSavedStories)
          .catch(() => {});
        return nextComic;
      });
      return updatedChars;
    });
  };

  const drawCharacterPortraitOnDemand = async (charIndex: number | null) => {
    if (charIndex === null || !characters[charIndex]) return;
    const targetIndex = charIndex;
    const char = characters[targetIndex];
    setIsDrawnPortraitGenerating(true);
    logFlow(
      `Draw portrait (Fast 1-Step): ${char.name || 'Hero'}`,
      `Char #${targetIndex + 1} | Photos: ${char.photoUrls?.length || 0} | Engine: ${imageEngine}`
    );
    try {
      const activePhoto = char.photoUrls?.[0];
      let visualPrompt = char.visualPrompt || char.description || "";

      // For Gemini (default), send the reference photo directly in ONE single multimodal call (0 extra vision/translation round-trips!)
      // Only call describePhotoLikeness if using a text-only engine (HF/Pollinations) and visualPrompt isn't cached yet
      if (activePhoto && imageEngine !== 'gemini' && !char.visualPrompt) {
        try {
          const likenessDesc = await describePhotoLikeness(activePhoto, char.name || "Hero");
          if (likenessDesc && likenessDesc.trim()) {
            visualPrompt = [likenessDesc.trim(), char.description?.trim()].filter(Boolean).join(" ");
          }
        } catch (err) {
          console.error("Failed to analyze photo likeness, falling back to description", err);
        }
      }

      const rawUrl = await generateCharacterImage(
        char.name || "Hero",
        visualPrompt,
        artStyle,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        activePhoto
      );
      if (rawUrl) {
        let compressedUrl = rawUrl;
        try {
          if (rawUrl.startsWith('data:image/')) {
            compressedUrl = await shrinkImage(rawUrl, 380);
          }
        } catch (shrinkErr) {
          console.error("Failed to compress portrait", shrinkErr);
        }

        const explicitChildVisualPrompt = visualPrompt?.trim()
          ? visualPrompt.trim()
          : `A young child (around 6-7 years old) named ${char.name || 'Hero'} with soft, youthful, round facial features, smooth skin, friendly kid eyes, clean face without any facial hair. ${char.description || ''}`.trim();

        setCharacters(prev => {
          const updatedChars = prev.map((c, idx) =>
            idx === targetIndex
              ? { ...c, drawnPortraitUrl: compressedUrl, visualPrompt: explicitChildVisualPrompt }
              : c
          );
          setComic(prevComic => {
            if (!prevComic) return null;
            const nextComic = { ...prevComic, characters: updatedChars };
            saveStoryToDB({ ...nextComic, savedAt: Date.now() } as any)
              .then(() => getStoredLibrary())
              .then(setSavedStories)
              .catch(() => {});
            return nextComic;
          });
          return updatedChars;
        });
        
        setAiStats(prev => ({
          ...prev,
          characterCalls: prev.characterCalls + 1,
          lastApiStatus: `200 OK - Fast 1-Step Portrait Generated for ${char.name || 'Hero'}`
        }));
      }
    } catch (e: any) {
      console.error("On-demand avatar drawing failed", e);
      alert(language === 'he' 
        ? `שגיאה בציור הפורטרט: ${e.message || "מכסת ה-AI עמוסה, אנא נסה שוב בעוד דקה"}`
        : `Drawing failed: ${e.message || "Quota limits reached, please retry in 1 minute."}`
      );
    } finally {
      setIsDrawnPortraitGenerating(false);
    }
  };

  useEffect(() => {
    isAutoplayRef.current = isAutoplay;
  }, [isAutoplay]);

  const updateStorageUsage = async () => {
    try {
      const usage = await calculateStorageUsage();
      setStorageUsage({ usedMB: usage.usedMB, percent: usage.percent });
    } catch (e) {
      setStorageUsage({ usedMB: '0.00', percent: 0 });
    }
  };

  useEffect(() => {
    updateStorageUsage();
  }, [savedStories]);

  const clearEntireBookshelf = async () => {
    const confirmClear = window.confirm(
      language === 'he' 
        ? "⚠️ האם אתם בטוחים שברצונכם לפנות את כל מדף הספרים שלכם? פעולה זו תימחק את כל הסיפורים לצמיתות ותפנה מקום לסיפורים חדשים!" 
        : language === 'fr'
        ? "⚠️ Voulez-vous vraiment vider toute votre bibliothèque ? Vos bandes dessinées seront supprimées définitivement pour libérer de l'espace."
        : "⚠️ Are you sure you want to clear your entire bookshelf? This will delete all saved comic stories permanently to free up storage space."
    );
    if (confirmClear) {
      try {
        await clearEntireLibraryFromDB();
        localStorage.removeItem('comicskido_library_v1'); // Clean up old storage space
        localStorage.removeItem(SESSION_STORAGE_KEY);
        setSavedStories([]);
        await updateStorageUsage();
      } catch (e) {
        console.error("Failed to clear shelf", e);
      }
    }
  };

  // Load saved stories on mount, checking IndexedDB and automatically migrating legacy localStorage books
  useEffect(() => {
    const loadSavedStoriesOnMount = async () => {
      try {
        let dbStories = await getStoredLibrary();
        
        // Check if old legacy localstorage exists
        const legacyStored = localStorage.getItem('comicskido_library_v1');
        if (legacyStored) {
          try {
            const decoded = JSON.parse(legacyStored);
            if (Array.isArray(decoded) && decoded.length > 0) {
              console.log("Migrating legacy books to roomy unlimited IndexedDB storage...");
              for (const legacyStory of decoded) {
                // Generate a key if missing
                if (!legacyStory.id) {
                  legacyStory.id = 'comic_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
                }
                if (!dbStories.some(s => s.id === legacyStory.id || s.title === legacyStory.title)) {
                  await saveStoryToDB(legacyStory);
                  dbStories.push(legacyStory);
                }
              }
              // Safely delete legacy key so we don't duplicate on next startup
              localStorage.removeItem('comicskido_library_v1');
            }
          } catch (migrateErr) {
            console.error("Migration from legacy localStorage failed:", migrateErr);
          }
        }
        
        setSavedStories(dbStories);
        // Hydrate active comic AND character avatars from IndexedDB so panels and artwork are never lost
        setComic(prev => {
          if (!dbStories.length) return prev;
          if (prev) {
            const match = dbStories.find(s => (prev.id && s.id === prev.id) || (s.title && s.title === prev.title));
            if (match) {
              const mergedPanels = (prev.panels || []).map((p, idx) => {
                const dbPanel = match.panels?.[idx];
                return {
                  ...p,
                  imageUrl: (p.imageUrl && p.imageUrl.trim().length > 0) ? p.imageUrl : (dbPanel?.imageUrl || '')
                };
              });
              if (match.characters?.length) {
                setCharacters(currChars => {
                  const currHasAvatars = currChars.some(c => c.drawnPortraitUrl || (c.photoUrls && c.photoUrls.length > 0));
                  return !currHasAvatars ? match.characters! : currChars;
                });
              }
              return {
                ...match,
                ...prev,
                panels: mergedPanels,
                characters: match.characters?.length ? match.characters : prev.characters,
              };
            }
            return prev;
          }
          const latest = dbStories[0];
          if (latest?.characters?.length) {
            setCharacters(currChars => {
              const currHasAvatars = currChars.some(c => c.drawnPortraitUrl || (c.photoUrls && c.photoUrls.length > 0));
              return !currHasAvatars ? latest.characters! : currChars;
            });
          }
          return latest;
        });
        await updateStorageUsage();
      } catch (e) {
        console.error("Failed to load stories library from IndexedDB", e);
      }
    };
    loadSavedStoriesOnMount();
  }, []);

  const saveCurrentStoryToLibrary = async (silent: boolean = false, comicOverride?: ComicStory) => {
    const targetComic = comicOverride || comic;
    if (!targetComic) return;
    try {
      // Ensure current comic has an ID to prevent overlap
      const activeId = targetComic.id || 'comic_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
      if (!targetComic.id) {
        targetComic.id = activeId;
      }
      
      // Preserve existing image data from database so saving from state never wipes artwork images
      const existingList = await getStoredLibrary();
      const existingStory = existingList.find(s => s.id === activeId || (s.title && s.title === targetComic.title));

      const preservedPanels = (targetComic.panels || []).map((panel, idx) => {
        const existingPanel = existingStory?.panels?.[idx];
        if ((!panel.imageUrl || panel.imageUrl.trim().length === 0) && existingPanel?.imageUrl) {
          return { ...panel, imageUrl: existingPanel.imageUrl };
        }
        return panel;
      });

      const preservedCharacters = (targetComic.characters?.length ? targetComic.characters : characters).map((char, idx) => {
        const existingChar = existingStory?.characters?.find(c => c.name.toLowerCase() === char.name.toLowerCase()) || existingStory?.characters?.[idx];
        return {
          ...char,
          drawnPortraitUrl: char.drawnPortraitUrl || existingChar?.drawnPortraitUrl,
          photoUrls: (char.photoUrls && char.photoUrls.length > 0) ? char.photoUrls : (existingChar?.photoUrls || [])
        };
      });

      const storyToSave: ComicStory = {
        ...targetComic,
        id: activeId,
        panels: preservedPanels,
        characters: preservedCharacters,
        savedAt: Date.now()
      };

      // Put in DB (non-destructive merge)
      await saveStoryToDB(storyToSave as any);

      // Reload list from DB to ensure state represents real database
      const refreshedList = await getStoredLibrary();
      setSavedStories(refreshedList);
      setComic(storyToSave);
      
      if (!silent) {
        setSaveToast({ 
          show: true, 
          message: language === 'he' 
            ? '📖 הספר נשמר בהצלחה בספרייה הענקית שלכם!' 
            : language === 'fr' 
            ? '📖 Histoire enregistrée dans votre bibliothèque !' 
            : '📖 Story saved successfully to your Library!' 
        });
        setTimeout(() => setSaveToast({ show: false, message: '' }), 4000);
      }
    } catch (e) {
      console.error("Failed to save story to library", e);
      if (!silent) {
        setSaveToast({ 
          show: true, 
          message: language === 'he' 
            ? '⚠️ שגיאה בשמירת הספר בזיכרון המכשיר.' 
            : language === 'fr' 
            ? '⚠️ Erreur d\'enregistrement de l\'histoire.' 
            : '⚠️ Failed to save story to device storage.' 
        });
        setTimeout(() => setSaveToast({ show: false, message: '' }), 6000);
      }
    }
  };

  const deleteSavedStoryFromLibrary = async (id: string | undefined, title: string) => {
    try {
      // 1. Delete from IndexedDB by ID and/or title
      await deleteStoryFromDB(id || '', title);

      // 2. Clean up any legacy localStorage entry
      try {
        const legacyStored = localStorage.getItem('comicskido_library_v1');
        if (legacyStored) {
          const parsed = JSON.parse(legacyStored);
          if (Array.isArray(parsed)) {
            const updated = parsed.filter((s: any) => (id ? s.id !== id : true) && s.title !== title);
            localStorage.setItem('comicskido_library_v1', JSON.stringify(updated));
          }
        }
      } catch (_) {}

      // 3. If the active comic in memory matches this story, detach ID so autosave won't re-save it
      setComic(prev => {
        if (!prev) return null;
        if ((id && prev.id === id) || (title && prev.title === title)) {
          return { ...prev, id: undefined };
        }
        return prev;
      });

      // 4. Optimistically remove from state so UI updates instantaneously
      setSavedStories(prev => prev.filter(s => (id ? s.id !== id : true) && s.title !== title));

      // 5. Re-sync from DB and update bookshelf storage counter
      const refreshedList = await getStoredLibrary();
      setSavedStories(refreshedList);
      await updateStorageUsage();

      // 6. User feedback toast
      setSaveToast({
        show: true,
        message: language === 'he'
          ? `🗑️ הספר "${title}" נמחק בהצלחה מהספרייה.`
          : language === 'fr'
          ? `🗑️ Histoire "${title}" supprimée de la bibliothèque.`
          : `🗑️ Story "${title}" deleted from library.`
      });
      setTimeout(() => setSaveToast({ show: false, message: '' }), 4000);
      logFlow('Story deleted', `Removed "${title}" (ID: ${id || 'none'}) from local bookshelf`);
    } catch (e) {
      console.error("Failed to delete story from library", e);
      setSaveToast({
        show: true,
        message: language === 'he'
          ? '⚠️ שגיאה במחיקת הספר.'
          : '⚠️ Failed to delete story.'
      });
      setTimeout(() => setSaveToast({ show: false, message: '' }), 4000);
    }
  };

  const THEME_COLORS = [
    { name: 'Orange', value: '#FF6321' },
    { name: 'Blue', value: '#0084FF' },
    { name: 'Green', value: '#00D166' },
    { name: 'Purple', value: '#A040FF' },
    { name: 'Pink', value: '#FF4081' },
    { name: 'Yellow', value: '#FFB800' },
    { name: 'Rainbow', value: 'rainbow' }
  ];

  useEffect(() => {
    if (accentColor === 'rainbow') {
      document.documentElement.style.setProperty('--accent', '#FF6321'); // Fallback
    } else {
      document.documentElement.style.setProperty('--accent', accentColor);
    }
  }, [accentColor]);

  // Persistence logic
  const saveState = () => {
    if (!sessionHydratedRef.current) return;
    try {
      // Never overwrite a saved story with an empty one (reload race / StrictMode)
      const existing = readSavedSession();
      const storyToSave =
        storyText.trim() || existing?.storyText || '';

      const stateToSave = slimSessionForStorage({
        storyText: storyToSave,
        characters,
        layout,
        artStyle,
        voicePersona,
        voiceGender,
        photoPool,
        language,
        enableAnimations,
        accentColor,
        // Don't persist "generating" — remount would dump users into a broken spinner
        step: step === 'generating' ? 'layout' : step,
        comic,
        totalTokens,
        aiStats,
        activePanel
      });
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(stateToSave));
    } catch (e) {
      console.warn("Failed to save state to localStorage", e);
      // Last-ditch: preserve at least the story text so Generate doesn't say "empty"
      try {
        const existing = readSavedSession();
        localStorage.setItem(
          SESSION_STORAGE_KEY,
          JSON.stringify({
            ...(existing || {}),
            storyText: storyText.trim() || existing?.storyText || '',
            step: step === 'generating' ? 'layout' : step,
          })
        );
      } catch (_) {}
    }
  };

  const loadState = () => {
    const data = readSavedSession();
    if (data) {
      try {
        setStoryText(data.storyText || '');
        setCharacters(data.characters || []);
        setLayout(data.layout || 4);
        setArtStyle(data.artStyle || 'vibrant');
        setVoicePersona(data.voicePersona || 'storyteller');
        if (data.voiceGender) setVoiceGender(data.voiceGender);
        setPhotoPool(data.photoPool || []);
        setLanguage(data.language || 'en');
        if (data.enableAnimations !== undefined) setEnableAnimations(data.enableAnimations);
        if (data.accentColor) setAccentColor(data.accentColor);
        if (data.comic) setComic(data.comic);
        if (data.totalTokens !== undefined) setTotalTokens(data.totalTokens);
        if (data.aiStats) setAiStats(data.aiStats);
        if (data.activePanel !== undefined) setActivePanel(data.activePanel);
        return true;
      } catch (e) {
        console.error("Failed to load saved story", e);
      }
    }
    return false;
  };

  // Mark session hydrated after first paint so autosave cannot wipe storyText on remount
  useEffect(() => {
    sessionHydratedRef.current = true;
    const saved = readSavedSession();
    if (saved?.storyText && !storyText.trim()) {
      setStoryText(saved.storyText);
      logFlow('Restored story text', `Recovered ${saved.storyText.length} chars from session after reload`);
    }
  }, []);

  useEffect(() => {
    saveState();
  }, [step, storyText, characters, layout, artStyle, voicePersona, voiceGender, photoPool, language, enableAnimations, accentColor, comic, totalTokens, aiStats, activePanel]);

  // Autoplay and sound playback coordination
  useEffect(() => {
    let autoplayTimer: NodeJS.Timeout;

    if (step === 'reader' && comic && comic.panels && comic.panels[activePanel]) {
      const panel = comic.panels[activePanel];

      if (isAutoplay) {
        // Stop any previous speech before starting this panel's narration
        stopSpeaking();

        // Run voice articulation (read both narrative caption and character dialogue)
        const fullPageSpeech = [panel.caption, panel.dialogue].filter(Boolean).join('. ');
        speak(
          fullPageSpeech,
          language,
          panel.mood,
          comic.voicePersona || voicePersona || 'storyteller',
          () => {
            // Callback when speaking finishes successfully (or errors out)
            if (isAutoplayRef.current && step === 'reader') {
              autoplayTimer = setTimeout(() => {
                if (isAutoplayRef.current && step === 'reader') {
                  setActivePanel((currentIdx) => {
                    if (currentIdx < comic.panels.length - 1) {
                      return currentIdx + 1;
                    } else {
                      setIsAutoplay(false); // Stop when comic finishes
                      return currentIdx;
                    }
                  });
                }
              }, 1500);
            }
          },
          comic.voiceGender || voiceGender || 'male'
        );
      } else {
        // Stop ongoing speech when switching panels manually
        stopSpeaking();
      }
    }

    return () => {
      if (autoplayTimer) {
        clearTimeout(autoplayTimer);
      }
    };
  }, [activePanel, isAutoplay, step]);

  // Turn off speech if exiting reader step
  useEffect(() => {
    if (step !== 'reader') {
      stopSpeaking();
    }
  }, [step]);

  // Keyboard navigation for forward / backward in Reader
  useEffect(() => {
    if (step !== 'reader' || !comic || !comic.panels?.length) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (isRTL) {
        if (e.key === 'ArrowLeft') {
          // In RTL, left arrow moves forward to next panel
          if (isAutoplay) setIsAutoplay(false);
          setActivePanel(p => Math.min(comic.panels.length - 1, p + 1));
        } else if (e.key === 'ArrowRight') {
          // In RTL, right arrow moves backward to prev panel
          if (isAutoplay) setIsAutoplay(false);
          setActivePanel(p => Math.max(0, p - 1));
        }
      } else {
        if (e.key === 'ArrowRight') {
          if (isAutoplay) setIsAutoplay(false);
          setActivePanel(p => Math.min(comic.panels.length - 1, p + 1));
        } else if (e.key === 'ArrowLeft') {
          if (isAutoplay) setIsAutoplay(false);
          setActivePanel(p => Math.max(0, p - 1));
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [step, comic, isRTL, isAutoplay]);

  const [panelError, setPanelError] = useState<string | null>(null);
  const [retryingPanelIndex, setRetryingPanelIndex] = useState<number | null>(null);

  const startGeneration = async () => {
    const resolvedStory =
      storyText.trim() ||
      readSavedSession()?.storyText?.trim() ||
      '';

    logFlow(
      'Start comic generation',
      `Layout: ${layout} panels | Style: ${artStyle} | Image engine: ${imageEngine} | Story engine: ${storyEngine} | Story chars: ${resolvedStory.length}`
    );

    if (!resolvedStory) {
      logger.addLog({
        category: 'STORY',
        level: 'error',
        title: 'Story Decomposition blocked — story text is empty',
        details: [
          `Step: ${step}`,
          `React storyText length: ${storyText.length}`,
          `Session storyText length: ${readSavedSession()?.storyText?.length ?? 0}`,
          `Characters: ${characters.map(c => c.name || '(unnamed)').join(', ') || '(none)'}`,
          'User was sent back to the Story step to paste/write the story again.',
        ].join('\n'),
      });
      setSaveToast({
        show: true,
        message: language === 'he' 
          ? '⚠️ יש להזין סיפור בשלב 1 (סיפור) לפני יצירת הקומיקס!' 
          : '⚠️ Please write or choose a story in Step 1 first!'
      });
      setTimeout(() => setSaveToast({ show: false, message: '' }), 5000);
      setGenerationError('Story text is empty');
      setIsGenerating(false);
      setStep('story');
      return;
    }

    // Heal in-memory story if it was lost after a reload but still in session storage
    if (!storyText.trim() && resolvedStory) {
      setStoryText(resolvedStory);
      logFlow('Healed empty storyText', `Restored ${resolvedStory.length} chars from session before generate`);
    }

    setStep('generating');
    setIsGenerating(true);
    setGenerationError(null);
    setGenerationProgress(5);
    setActivePanel(0);
    
    // Safety timeout of 120 seconds for the story outline step
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error("Generation timed out during story planning.")), 120000)
    );

    // Smooth placeholder progress bar during story decomposition
    const progressInterval = setInterval(() => {
      setGenerationProgress(prev => {
        if (prev < 28) {
          return prev + Math.random() * 2 + 1;
        }
        return prev;
      });
    }, 450);

    try {
      const textCallStartTime = Date.now();
      const activeStoryModel = storyEngine === 'huggingface' ? hfStorySubModel : geminiStorySubModel;
      const resultPromise = decomposeStory(resolvedStory, language, layout, characters, storyEngine, activeStoryModel, artStyle);
      const result = await Promise.race([resultPromise, timeoutPromise]) as any;
      const textCallDuration = Date.now() - textCallStartTime;
      
      clearInterval(progressInterval);

      if (!result || !result.panels || !Array.isArray(result.panels)) {
        throw new Error("AI returned an invalid story structure. Please try again.");
      }

      setGenerationProgress(30);

      if (result.usage) {
        setTotalTokens(prev => prev + (result.usage!.totalTokens || 0));
        setAiStats(prev => ({
          ...prev,
          textPromptTokens: prev.textPromptTokens + (result.usage?.promptTokens || 0),
          textCompletionTokens: prev.textCompletionTokens + (result.usage?.candidatesTokens || 0),
          textCalls: prev.textCalls + 1,
          textModelName: result.modelUsed || 'gemini-3.5-flash',
          lastApiResponseTimeMs: textCallDuration,
          lastApiStatus: '200 OK - Story Decomposed Successfully'
        }));
      }

      const initialComic: ComicStory = {
        id: 'comic_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9),
        title: result.title || "Untitled Comic",
        panels: (result.panels || []).map((p: any) => ({ ...p, imageUrl: '' })),
        language,
        layout,
        artStyle,
        voicePersona,
        voiceGender,
        characterVisuals: result.characterVisuals || [],
        characters: characters // Populate character cast with initial user uploads
      };
      setComic(initialComic);
      // Immediately persist initial comic to IndexedDB Library so it is never lost
      await saveStoryToDB({ ...initialComic, savedAt: Date.now() } as any);
      getStoredLibrary().then(setSavedStories).catch(() => {});

      // Run character portraits and panel image generation in the background sequentially to avoid quota-drowning concurrency spikes!
      const generateAllImagesInBackground = async () => {
        try {
          setPanelError(null);
          const updatedCharacters = [...characters];

          // 1. Use characterVisuals already extracted during decomposeStory (0 extra vision calls!)
          // and populate instant comic avatars (<50ms) from reference photos so Panel #1 starts immediately!
          for (let cIdx = 0; cIdx < updatedCharacters.length; cIdx++) {
            const char = updatedCharacters[cIdx];
            const matchingBlueprint = (result.characterVisuals || []).find(
              (cv: any) => cv.name && char.name && cv.name.toLowerCase() === char.name.toLowerCase()
            ) || (result.characterVisuals || [])[cIdx];

            const referencePrompt =
              char.visualPrompt ||
              (matchingBlueprint?.visualPrompt
                ? `${matchingBlueprint.visualPrompt}. ${char.description || ''}`.trim()
                : char.description || '');

            let avatarUrl = char.drawnPortraitUrl;
            if (!avatarUrl && char.photoUrls && char.photoUrls.length > 0) {
              // Instant (<50ms) comic-stylized avatar from photo so we don't block comic generation
              avatarUrl = await stylizePhotoAsComicAvatar(char.photoUrls[0], artStyle);
            }

            updatedCharacters[cIdx] = {
              ...char,
              drawnPortraitUrl: avatarUrl,
              visualPrompt: referencePrompt,
            };
          }

          setCharacters(updatedCharacters);

          // Dedicated tracking comic state to prevent race conditions during IndexedDB sync
          const runningComic: ComicStory = {
            ...initialComic,
            characters: updatedCharacters,
            panels: [...initialComic.panels]
          };

          setComic({ ...runningComic });
          await saveStoryToDB({ ...runningComic, savedAt: Date.now() } as any);
          getStoredLibrary().then(setSavedStories).catch(() => {});

          // Advance progress immediately to panel generation (zero delay!)
          setGenerationProgress(35);

          const panelsCount = result.panels.length;
          let completedImages = 0;

          // 2. Generate panel images sequentially to stay entirely within safety RPM and concurrency sandbox limits
          for (let i = 0; i < panelsCount; i++) {
            const panel = result.panels[i];
            try {
              const blueprintsList = updatedCharacters.map(c => {
                const matchingBlueprint = (result.characterVisuals || []).find((cv: any) => cv.name.toLowerCase() === c.name.toLowerCase());
                const vp = c.visualPrompt || (matchingBlueprint ? matchingBlueprint.visualPrompt : '') || c.description;
                return `${c.name}: ${vp}`;
              });
              const visualBlueprints = blueprintsList.join('. ');

              // Inject visual consistency guides directly to ensure drawings match nicely across panels!
              const imgStartTime = Date.now();
              const primaryAvatar = updatedCharacters.find(c => c.drawnPortraitUrl)?.drawnPortraitUrl || updatedCharacters[0]?.photoUrls?.[0];
              const imageUrl = await generatePanelImage(
                `${panel.imagePrompt}. Specific visual blueprints of characters: ${visualBlueprints}. Style: ${artStyle}.`,
                artStyle,
                undefined,
                undefined,
                undefined,
                undefined,
                undefined,
                primaryAvatar
              );
              
              // Compress/Downscale raw image immediately to avoid LocalStorage quota overflow errors (98% size reduction)
              let finalUrl = imageUrl;
              try {
                if (imageUrl && imageUrl.startsWith('data:image/')) {
                  finalUrl = await shrinkImage(imageUrl, 640);
                }
              } catch (shrinkErr) {
                console.error("Failed to compress generated panel", shrinkErr);
              }

              setAiStats(prev => ({
                ...prev,
                imageCalls: prev.imageCalls + 1,
                lastApiResponseTimeMs: Date.now() - imgStartTime,
                lastApiStatus: `200 OK - Panel #${i + 1} Drawn`
              }));

              // Update running comic and persist to IndexedDB with every single panel
              runningComic.panels[i] = { ...panel, imageUrl: finalUrl };
              runningComic.characters = updatedCharacters;
              setComic({ ...runningComic });

              try {
                await saveStoryToDB({ ...runningComic, savedAt: Date.now() } as any);
                const refreshed = await getStoredLibrary();
                setSavedStories(refreshed);
              } catch (dbErr) {
                console.warn(`[Auto-Save] IndexedDB panel #${i + 1} write notice:`, dbErr);
              }

              if (i < panelsCount - 1) {
                await new Promise(r => setTimeout(r, 1500));
              }
            } catch (e) {
              console.error(`Panel ${i} generation failed`, e);
              const errMsg = e instanceof Error ? e.message : String(e);
              setPanelError(errMsg);
              setAiStats(prev => ({
                ...prev,
                lastApiStatus: `Error - Panel #${i + 1} Failed (${imageEngine})`
              }));
              
              // Per RULES.md §3: Never substitute stock photos on failure — leave imageUrl empty so user can retry or switch engine
              runningComic.panels[i] = { ...panel, imageUrl: '' };
              setComic({ ...runningComic });
            } finally {
              completedImages++;
              const percent = 35 + Math.floor((completedImages / panelsCount) * 65);
              setGenerationProgress(Math.min(99, percent));
            }
          }
          
          setGenerationProgress(100);

          // Atomic final sync: ensure 100% of images and characters are guaranteed to be saved in IndexedDB
          try {
            await saveStoryToDB({ ...runningComic, savedAt: Date.now() } as any);
            const finalSavedList = await getStoredLibrary();
            setSavedStories(finalSavedList);
          } catch (finalSaveErr) {
            console.error("Final story library sync error:", finalSaveErr);
          }

          await new Promise(r => setTimeout(r, 650)); // let the user enjoy the 100% complete bar
          setStep('reader');
        } catch (error) {
          console.error("Background image generation task encountered an uncaught error:", error);
          setGenerationError(error instanceof Error ? error.message : "Uncaught background worker error.");
        } finally {
          setIsGenerating(false);
        }
      };

      // Execute panel generation in backgrounds
      generateAllImagesInBackground();

    } catch (error) {
      console.error("Generation failed:", error);
      clearInterval(progressInterval);
      setIsGenerating(false);
      const message = error instanceof Error ? error.message : "Oops! The AI got a bit shy. Please check your setup or try again.";
      logger.addLog({
        category: 'STORY',
        level: 'error',
        title: 'Story / generation failed',
        details: message,
      });
      setGenerationError(message);
    }
  };

  const retryPanel = async (index: number) => {
    if (!comic) return;
    
    const currentPanel = comic.panels[index];
    setRetryingPanelIndex(index);
    setPanelError(null);

    try {
      const blueprintsList = characters.map(c => {
        const matchingBlueprint = (comic.characterVisuals || []).find((cv: any) => cv.name.toLowerCase() === c.name.toLowerCase());
        const vp = c.visualPrompt || (matchingBlueprint ? matchingBlueprint.visualPrompt : '') || c.description;
        return `${c.name}: ${vp}`;
      });
      const visualBlueprints = blueprintsList.join('. ');

      const primaryAvatar = characters.find(c => c.drawnPortraitUrl)?.drawnPortraitUrl || characters[0]?.photoUrls?.[0];
      const imageUrl = await generatePanelImage(
        `${currentPanel.imagePrompt}. Specific visual blueprints of characters: ${visualBlueprints}. Style: ${artStyle}.`,
        artStyle,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        primaryAvatar
      );
      
      // Compress/Downscale raw image immediately to avoid LocalStorage quota overflow errors (98% size reduction)
      let finalUrl = imageUrl;
      try {
        if (imageUrl && imageUrl.startsWith('data:image/')) {
          finalUrl = await shrinkImage(imageUrl, 640);
        }
      } catch (shrinkErr) {
        console.error("Failed to compress retried panel image", shrinkErr);
      }

      setComic(prev => {
        if (!prev) return null;
        const updatedPanels = [...prev.panels];
        updatedPanels[index] = { ...currentPanel, imageUrl: finalUrl };
        const nextComic = { ...prev, panels: updatedPanels };
        saveStoryToDB({ ...nextComic, savedAt: Date.now() } as any)
          .then(() => getStoredLibrary())
          .then(setSavedStories)
          .catch(() => {});
        return nextComic;
      });
    } catch (e) {
      console.error(`Retry Panel ${index} failed`, e);
      const errMsg = e instanceof Error ? e.message : String(e);
      setPanelError(errMsg);
      setComic(prev => {
        if (!prev) return null;
        const updatedPanels = [...prev.panels];
        updatedPanels[index] = { ...currentPanel, imageUrl: '' };
        return { ...prev, panels: updatedPanels };
      });
    } finally {
      setRetryingPanelIndex(null);
    }
  };

  // Prices in USD for accurate AI API Cost Ledger
  const textPromptCost = (aiStats.textPromptTokens * 0.075) / 1000000;
  const textCompletionCost = (aiStats.textCompletionTokens * 0.30) / 1000000;
  const imageCost = aiStats.imageCalls * 0.03;
  const characterCost = aiStats.characterCalls * 0.03;
  const totalCostUSD = textPromptCost + textCompletionCost + imageCost + characterCost;

  const isCastingValid = characters.every(c => c.name && c.name.trim() !== '');

  if (isStandaloneLogsView) {
    return <StandaloneLogConsole />;
  }

  return (
    <div className={cn(
      "min-h-screen max-w-full overflow-x-hidden bg-accent text-black font-sans selection:bg-black selection:text-accent font-medium",
      accentColor === 'rainbow' && "animate-rainbow",
      isRTL && "text-right"
    )} dir={isRTL ? 'rtl' : 'ltr'}>
      
      {/* Floating Save library notification toast overlay */}
      <AnimatePresence>
        {saveToast.show && (
          <motion.div 
            initial={{ opacity: 0, y: -60, x: "-50%", scale: 0.9 }}
            animate={{ opacity: 1, y: 16, x: "-50%", scale: 1 }}
            exit={{ opacity: 0, y: -20, x: "-50%", scale: 0.95 }}
            className="fixed top-4 left-1/2 z-[100] bg-black text-accent text-sm md:text-base font-black px-6 py-4 rounded-2xl border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] flex items-center gap-3 max-w-[90%] text-center"
          >
            <Sparkles className="animate-pulse shrink-0" size={20} />
            <span>{saveToast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
      
      <AnimatePresence>
        {showCamera && (
          <CameraCapture 
            language={language}
            onClose={() => setShowCamera(false)}
            onCapture={handleCameraCapture}
          />
        )}
      </AnimatePresence>
      
      {/* Background decoration */}
      <div className="fixed inset-0 pointer-events-none opacity-10 no-print">
        <div className="absolute top-10 left-10 rotate-12"><BookOpen size={120} /></div>
        <div className="absolute bottom-10 right-10 -rotate-12"><Sparkles size={120} /></div>
      </div>

      <header className="relative z-20 px-2 py-1.5 sm:px-3 sm:py-2 bg-white/85 backdrop-blur-md border-b-2 border-black/10 no-print sticky top-0 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-1.5 sm:gap-2">
          
          {/* Row 1 (or Left on LG+ Screens / Tablet Landscape): Brand Logo + Utilities on < LG screens */}
          <div className="flex items-center justify-between gap-2 w-full lg:w-auto shrink-0">
            {/* Brand Logo & Title */}
            <div className="flex items-center gap-2 shrink-0">
              <div 
                className="bg-black text-accent p-1.5 sm:p-2 rounded-xl shadow-md cursor-pointer hover:scale-105 active:scale-95 transition-transform shrink-0 touch-manipulation select-none" 
                onClick={() => setStep('landing')}
                title="Comicskido Home"
              >
                <Sparkles size={18} />
              </div>
              <div className="flex flex-col select-none">
                <h1 
                  className={cn(
                    "text-lg sm:text-xl font-black tracking-tighter uppercase italic leading-none cursor-pointer",
                    accentColor === 'rainbow' && "rainbow-text"
                  )}
                  onClick={() => setStep('landing')}
                >
                  Comicskido
                </h1>
                <span className="text-[8px] sm:text-[9px] font-black uppercase text-accent tracking-wider mt-0.5 leading-none">
                  AI Comic Studio
                </span>
              </div>
            </div>

            {/* Utility Cluster: Visible on small/tablet/portrait screens (< LG) with finger-friendly touch targets */}
            <div className="flex lg:hidden items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Theme Colors for Tablets (Visible on screens >= 640px / sm) */}
              <div className="hidden sm:flex items-center gap-1 bg-white/70 p-1 rounded-full border border-black/20 shadow-xs">
                {THEME_COLORS.map(color => (
                  <button 
                    key={color.value}
                    onClick={() => setAccentColor(color.value)}
                    className={cn(
                      "w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border border-black/20 transition-all hover:scale-125 active:scale-95 flex-shrink-0 cursor-pointer touch-manipulation",
                      color.value === 'rainbow' && "animate-rainbow",
                      accentColor === color.value ? "ring-2 ring-black scale-110" : "opacity-55 hover:opacity-90"
                    )}
                    style={color.value !== 'rainbow' ? { backgroundColor: color.value } : {}}
                    title={color.name}
                  />
                ))}
              </div>

              {/* Finger-friendly About Studio Button */}
              <button
                type="button"
                onClick={() => setShowAboutModal(true)}
                className="flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 bg-white hover:bg-neutral-100 text-black rounded-full border-2 border-black text-xs sm:text-sm font-black transition-all shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] active:scale-95 cursor-pointer touch-manipulation select-none"
                title={language === 'he' ? "אודות האולפן, מפתח וגרסה" : "About Studio, Developer & Version"}
              >
                ℹ️
              </button>
              {/* Finger-friendly Language Selector for Tablets */}
              <div className="flex items-center gap-0.5 bg-white/95 rounded-full p-0.5 sm:p-1 border-2 border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] select-none">
                {[
                  { code: 'en', label: 'EN' },
                  { code: 'he', label: 'עב' },
                  { code: 'fr', label: 'FR' },
                  { code: 'es', label: 'ES' },
                  { code: 'de', label: 'DE' }
                ].map(lang => (
                  <button
                    key={lang.code}
                    onClick={() => setLanguage(lang.code as Language)}
                    className={cn(
                      "px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[11px] font-black transition-all cursor-pointer touch-manipulation active:scale-95",
                      language === lang.code 
                        ? "bg-black text-white shadow-sm" 
                        : "text-black/50 hover:text-black"
                    )}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>

              {/* Tablet-friendly Cost pill */}
              <button
                type="button"
                onClick={() => setShowModelReportModal(true)}
                className="inline-flex items-center gap-1 bg-white border-2 border-black px-2 sm:px-2.5 py-1 rounded-full active:scale-95 cursor-pointer transition-transform shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] text-[9px] sm:text-[10px] font-black text-black touch-manipulation select-none"
                title={language === 'he' ? "סטטוס AI, טוקנים ועלויות" : "AI Status & Cost"}
              >
                <span className="relative flex h-1.5 w-1.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                </span>
                <span className="bg-[#FFB800] text-black font-black px-1.5 py-0.2 rounded-full border border-black font-mono text-[9px]">
                  ${totalCostUSD.toFixed(3)}
                </span>
              </button>

              {/* Tablet-friendly Engine Settings Button */}
              <button
                type="button"
                onClick={() => setShowDiagnostics(true)}
                className="flex items-center gap-1 px-2 sm:px-2.5 py-1 bg-black text-white hover:bg-neutral-800 rounded-full border-2 border-black text-[9px] sm:text-[10px] font-black uppercase transition-all shadow-[1px_1px_0px_0px_rgba(0,0,0,0.2)] active:scale-95 cursor-pointer touch-manipulation select-none"
                title={language === 'he' ? "הגדרות מנוע AI ומודלים" : "AI Engine Settings"}
              >
                <span className={cn(
                  "w-1.5 h-1.5 rounded-full shrink-0",
                  imageEngine === 'gemini' ? "bg-purple-400" : imageEngine === 'huggingface' ? "bg-amber-400" : "bg-blue-400"
                )} />
                <span className="text-[9px]">⚙️</span>
              </button>
            </div>
          </div>

          {/* Row 2 (or Center on LG+): 5-Tab Studio Navigation — Permanently Visible, Centered & Finger-Tappable */}
          <nav className="flex items-center justify-center gap-1 sm:gap-2 bg-white/95 px-2 py-1 sm:px-3 sm:py-1.5 rounded-full border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] shrink-0 max-w-full overflow-x-auto scrollbar-hide mx-auto lg:mx-0 select-none touch-manipulation">
            {([
              { id: 'landing', num: '📚', label: language === 'he' ? 'ספרייה' : language === 'fr' ? 'Biblio' : 'Library' },
              { id: 'story', num: '1', label: language === 'he' ? 'סיפור' : language === 'fr' ? 'Histoire' : 'Story' },
              { id: 'casting', num: '2', label: language === 'he' ? 'דמויות' : language === 'fr' ? 'Personnages' : 'Cast' },
              { id: 'layout', num: '3', label: language === 'he' ? 'עיצוב' : language === 'fr' ? 'Style' : 'Style' },
              { id: 'reader', num: '4', label: language === 'he' ? 'קריאה' : language === 'fr' ? 'Lecture' : 'Read', disabled: !comic }
            ] as const).map((item) => {
              const isActive = step === item.id || (step === 'generating' && item.id === 'layout');
              const isDisabled = 'disabled' in item && item.disabled;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isDisabled || isGenerating}
                  onClick={() => {
                    if (step === 'reader' && item.id === 'landing' && comic) {
                      saveCurrentStoryToLibrary(true);
                    }
                    setStep(item.id as Step);
                  }}
                  className={cn(
                    "px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full text-xs sm:text-xs font-black uppercase transition-all flex items-center gap-1.5 shrink-0 select-none touch-manipulation active:scale-95",
                    isActive
                      ? "bg-black text-accent shadow-sm scale-102"
                      : isDisabled
                      ? "opacity-30 cursor-not-allowed"
                      : "text-black/70 hover:text-black hover:bg-black/5 cursor-pointer"
                  )}
                >
                  <span className="w-4 h-4 rounded-full bg-current/15 flex items-center justify-center text-[9px] sm:text-[10px] shrink-0 font-bold">
                    {item.num}
                  </span>
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Section on LG+ Screens / Tablet Landscape (Theme Colors, Language, Detailed Cost, Engine Settings) */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            {/* Theme Colors (compact) */}
            <div className="flex items-center gap-1 bg-white/60 p-1 rounded-full border border-black/15">
              {THEME_COLORS.map(color => (
                <button 
                  key={color.value}
                  onClick={() => setAccentColor(color.value)}
                  className={cn(
                    "w-3.5 h-3.5 rounded-full border border-black/20 transition-all hover:scale-125 flex-shrink-0 cursor-pointer",
                    color.value === 'rainbow' && "animate-rainbow",
                    accentColor === color.value ? "ring-2 ring-black scale-110" : "opacity-50 hover:opacity-90"
                  )}
                  style={color.value !== 'rainbow' ? { backgroundColor: color.value } : {}}
                  title={color.name}
                />
              ))}
            </div>

            {/* Language Selector */}
            <div className="flex items-center gap-0.5 bg-white/80 rounded-full p-1 border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
              {[
                { code: 'en', label: 'EN' },
                { code: 'he', label: 'עב' },
                { code: 'fr', label: 'FR' },
                { code: 'es', label: 'ES' },
                { code: 'de', label: 'DE' }
              ].map(lang => (
                <button
                  key={lang.code}
                  onClick={() => setLanguage(lang.code as Language)}
                  className={cn(
                    "px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] font-black transition-all cursor-pointer",
                    language === lang.code 
                      ? "bg-black text-white shadow-sm" 
                      : "text-black/50 hover:text-black"
                  )}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            {/* Top Header Token, Balance & Cost Pill Button */}
            <button
              type="button"
              onClick={() => setShowModelReportModal(true)}
              className="inline-flex items-center gap-1.5 bg-white border-2 border-black px-2 py-1 rounded-full hover:scale-[1.01] active:scale-[0.99] cursor-pointer transition-transform shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] text-[10px] font-black text-black"
              title={language === 'he' ? "סטטוס AI, טוקנים ועלויות - לחץ לפירוט" : "AI Status, Tokens & Cost - Click for details"}
            >
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="bg-[#FFB800] text-black font-black px-1.5 py-0.5 rounded-full border border-black font-mono text-[10px]">
                ${totalCostUSD.toFixed(4)}
              </span>
              <span className="text-accent font-black uppercase text-[10px]">
                {language === 'he' ? "פירוט ➔" : "Details ➔"}
              </span>
            </button>

            {/* Active Image Engine & AI Settings Trigger (RULES.md §1) */}
            <button
              type="button"
              onClick={() => setShowDiagnostics(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 bg-black text-white hover:bg-neutral-800 rounded-full border-2 border-black text-[10px] sm:text-xs font-black uppercase transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,0.2)] cursor-pointer"
              title={language === 'he' ? "הגדרות מנוע AI ומודלים" : "AI Engine & Studio Settings"}
            >
              <span className={cn(
                "w-2 h-2 rounded-full shrink-0",
                imageEngine === 'gemini' ? "bg-purple-400" : imageEngine === 'huggingface' ? "bg-amber-400" : "bg-blue-400"
              )} />
              <span>
                {imageEngine === 'gemini' ? 'Gemini' : imageEngine === 'huggingface' ? 'HF' : 'Pollin.'}
              </span>
              <span className="opacity-70">⚙️</span>
            </button>

            {/* About Studio Button (XL) */}
            <button
              type="button"
              onClick={() => setShowAboutModal(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 bg-white hover:bg-neutral-100 text-black rounded-full border-2 border-black text-[10px] sm:text-xs font-black uppercase transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer"
              title={language === 'he' ? "אודות האולפן, מפתח, גרסה ורישיון" : "About Studio, Developer, Version & License"}
            >
              <span>ℹ️</span>
              <span>{language === 'he' ? "אודות" : language === 'fr' ? "À propos" : language === 'es' ? "Acerca de" : language === 'de' ? "Über" : "About"}</span>
            </button>
          </div>

        </div>
      </header>

      <main className={cn(
        "relative z-10 mx-auto px-3 py-2 sm:py-3 transition-all",
        step === 'reader' ? "max-w-6xl w-full" : "max-w-4xl"
      )}>
        <MotionConfig transition={enableAnimations ? undefined : { duration: 0 }}>
          <AnimatePresence mode="wait">
          {step === 'landing' && (
            <motion.div 
              key="landing"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="text-center space-y-3 max-w-5xl mx-auto"
            >
              {/* Header / Hero + Primary Action Banner — Beautiful & spacious across all screen sizes */}
              <div className="bg-white/90 border-3 border-black rounded-3xl p-4 sm:p-6 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 text-left" dir={isRTL ? "rtl" : "ltr"}>
                <div className={cn("space-y-1.5 flex-1 min-w-0 text-center lg:text-start", isRTL && "lg:text-right")}>
                  <h2 className={cn(
                    "text-xl sm:text-2xl md:text-3xl font-black tracking-tight uppercase leading-tight text-black",
                    accentColor === 'rainbow' && "rainbow-text"
                  )}>
                    {t.heroMe}
                  </h2>
                  <p className="text-xs sm:text-sm font-semibold opacity-75 italic max-w-2xl leading-relaxed mx-auto lg:mx-0">
                    {t.vision}
                  </p>
                </div>

                <div className={cn("flex flex-wrap items-center justify-center lg:justify-end gap-2.5 shrink-0 w-full lg:w-auto", isRTL && "lg:justify-start")}>
                  {comic && (
                    <button
                      type="button"
                      onClick={() => setStep('reader')}
                      className="px-4 py-2.5 bg-[#FFB800] hover:bg-[#E6A600] text-black font-black uppercase italic text-xs sm:text-sm rounded-full border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex items-center gap-1.5 cursor-pointer transition-transform active:scale-95 touch-manipulation shrink-0"
                    >
                      <Play size={13} fill="currentColor" />
                      <span>{language === 'he' ? "חזרה לקריאה ➔" : "Return to Reader ➔"}</span>
                    </button>
                  )}
                  <button 
                    onClick={() => setStep('story')}
                    className="bg-black text-accent hover:bg-neutral-800 px-5 py-2.5 sm:px-6 sm:py-3 rounded-full text-xs sm:text-sm font-black uppercase italic flex items-center justify-center gap-2 transition-transform hover:scale-102 active:scale-95 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] border-2 border-black cursor-pointer touch-manipulation shrink-0"
                  >
                    <Sparkles size={16} />
                    <span>{language === 'he' ? "צור קומיקס חדש ✨" : language === 'fr' ? "Créer ma BD ✨" : "Create New Comic ✨"}</span>
                  </button>
                  {localStorage.getItem(SESSION_STORAGE_KEY) && (
                    <button 
                      onClick={() => {
                        if (loadState()) setStep('story');
                      }}
                      className="px-3.5 py-2 bg-neutral-100 hover:bg-neutral-200 text-black rounded-full border border-black/30 text-[10px] sm:text-xs font-bold uppercase transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 touch-manipulation shrink-0"
                      title={t.restoreStory}
                    >
                      <RotateCcw size={11} />
                      <span>{language === 'he' ? "שחזר טיוטה" : "Restore Draft"}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Personal Library Bookshelf - Direct Visual Thumbnails Grid */}
              <div className="space-y-2 pt-1" dir={isRTL ? "rtl" : "ltr"}>
                <div className="flex items-center justify-between gap-2 px-1">
                  <h3 className="text-sm sm:text-base font-black uppercase italic flex items-center gap-1.5 text-black">
                    <span>📚 {language === 'he' ? "מדף ספרי הקומיקס שלי" : language === 'fr' ? "Ma bibliothèque" : "My Comic Bookshelf"}</span>
                    <span className="bg-black text-accent text-[9px] sm:text-[10px] font-black uppercase px-2 py-0.2 rounded-full border border-black">
                      {savedStories.length}
                    </span>
                  </h3>

                  {savedStories.length > 0 && (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-neutral-600 hidden sm:inline">
                        {storageUsage.usedMB} MB / 500 MB
                      </span>
                      <button
                        onClick={clearEntireBookshelf}
                        className="px-2 py-0.5 bg-rose-50 hover:bg-rose-100 text-rose-800 border border-black/30 rounded-lg text-[9px] font-black uppercase transition-all cursor-pointer"
                      >
                        {language === 'he' ? "🧹 פינוי" : "🧹 Clear"}
                      </button>
                    </div>
                  )}
                </div>

                {savedStories.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
                    {savedStories.map((saved, idx) => {
                      const coverImage = saved.panels && saved.panels[0]?.imageUrl;
                      const activeItemKey = saved.id || `title_${saved.title}_${idx}`;

                      return (
                        <div
                          key={activeItemKey}
                          className="bg-white border-2 border-black rounded-xl p-2 hover:-translate-y-1 transition-all shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between group relative overflow-hidden text-left"
                          dir={isRTL ? "rtl" : "ltr"}
                        >
                          {/* Comic Book Cover Aspect Ratio Thumbnail (Direct Click to Read!) */}
                          <div 
                            className="aspect-[3/4] w-full bg-neutral-100 border-2 border-black rounded-lg overflow-hidden relative shadow-xs cursor-pointer group-hover:ring-2 group-hover:ring-accent transition-all"
                            onClick={() => {
                              setComic(saved);
                              if (saved.characters) setCharacters(saved.characters);
                              if (saved.artStyle) setArtStyle(saved.artStyle);
                              if (saved.voicePersona) setVoicePersona(saved.voicePersona);
                              if (saved.voiceGender) setVoiceGender(saved.voiceGender);
                              if (saved.layout) setLayout(saved.layout);
                              if (saved.language) setLanguage(saved.language);
                              setActivePanel(0);
                              setIsMuted(false);
                              setIsAutoplay(true);
                              setStep('reader');
                            }}
                            title={language === 'he' ? "לחץ לפתיחה וקריאה אוטומטית" : "Click to read & autoplay"}
                          >
                            {coverImage ? (
                              <img 
                                src={coverImage} 
                                alt={saved.title} 
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                                referrerPolicy="no-referrer" 
                              />
                            ) : (
                              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-100 to-orange-100 p-2 text-center">
                                <BookOpen size={24} className="text-accent/80 mb-1" />
                                <span className="text-[8px] font-black uppercase text-black/60 line-clamp-1">{saved.artStyle}</span>
                              </div>
                            )}

                            {/* Art Style badge on Cover */}
                            <div className={cn(
                              "absolute top-1 bg-black/90 text-white px-1.5 py-0.5 rounded text-[7.5px] font-black uppercase tracking-wider border border-white/20",
                              isRTL ? "right-1" : "left-1"
                            )}>
                              {saved.artStyle}
                            </div>

                            {/* Page count badge */}
                            <div className={cn(
                              "absolute top-1 bg-accent text-black px-1.5 py-0.5 rounded text-[7.5px] font-black uppercase tracking-wider border border-black",
                              isRTL ? "left-1" : "right-1"
                            )}>
                              {saved.panels.length} {language === 'he' ? "עמ'" : "p."}
                            </div>

                            {/* Hover Play Overlay */}
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <div className="w-10 h-10 rounded-full bg-accent text-black flex items-center justify-center border-2 border-black shadow-md transform group-hover:scale-110 transition-transform">
                                <Play size={16} fill="currentColor" className="translate-x-0.5" />
                              </div>
                            </div>
                          </div>

                          {/* Title & Quick Action Bar */}
                          <div className="pt-2 space-y-1">
                            <h4 
                              onClick={() => {
                                setComic(saved);
                                if (saved.characters) setCharacters(saved.characters);
                                if (saved.artStyle) setArtStyle(saved.artStyle);
                                if (saved.voicePersona) setVoicePersona(saved.voicePersona);
                                if (saved.voiceGender) setVoiceGender(saved.voiceGender);
                                if (saved.layout) setLayout(saved.layout);
                                if (saved.language) setLanguage(saved.language);
                                setActivePanel(0);
                                setIsMuted(false);
                                setIsAutoplay(true);
                                setStep('reader');
                              }}
                              className={cn(
                                "text-xs font-black uppercase italic leading-tight line-clamp-1 text-black hover:text-accent cursor-pointer transition-colors",
                                isRTL ? "text-right" : "text-left"
                              )}
                              title={saved.title}
                            >
                              {saved.title}
                            </h4>

                            <div className="flex items-center justify-between gap-1.5 pt-1">
                              <button
                                onClick={() => {
                                  setComic(saved);
                                  if (saved.characters) setCharacters(saved.characters);
                                  if (saved.artStyle) setArtStyle(saved.artStyle);
                                  if (saved.voicePersona) setVoicePersona(saved.voicePersona);
                                  if (saved.voiceGender) setVoiceGender(saved.voiceGender);
                                  if (saved.layout) setLayout(saved.layout);
                                  if (saved.language) setLanguage(saved.language);
                                  setActivePanel(0);
                                  setIsMuted(false);
                                  setIsAutoplay(true);
                                  setStep('reader');
                                }}
                                className="flex-1 bg-black hover:bg-neutral-800 text-accent py-1.5 px-2 rounded-lg text-[10px] sm:text-xs font-black uppercase flex items-center justify-center gap-1.5 active:scale-95 cursor-pointer shadow-xs border border-black touch-manipulation select-none min-h-[34px]"
                              >
                                <Play size={11} fill="currentColor" />
                                <span>{language === 'he' ? "נגן" : "Play"}</span>
                              </button>

                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const promptMessage = language === 'he'
                                    ? `האם למחוק את הסיפור "${saved.title}" מהספרייה?`
                                    : language === 'fr'
                                    ? `Supprimer "${saved.title}" de votre bibliothèque ?`
                                    : `Delete "${saved.title}" from your bookshelf?`;
                                  if (window.confirm(promptMessage)) {
                                    deleteSavedStoryFromLibrary(saved.id, saved.title);
                                  }
                                }}
                                className="p-1.5 sm:p-2 min-h-[34px] min-w-[34px] rounded-lg border border-black bg-white hover:bg-rose-50 hover:border-red-600 text-black hover:text-red-600 transition-colors flex items-center justify-center cursor-pointer shrink-0 shadow-xs active:scale-95 touch-manipulation select-none"
                                title={language === 'he' ? `מחיקת ${saved.title}` : `Delete ${saved.title}`}
                                aria-label={language === 'he' ? `מחיקת ${saved.title}` : `Delete ${saved.title}`}
                              >
                                <Trash2 size={12} className="text-black hover:text-red-600 transition-colors" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="border-3 border-dashed border-black/25 rounded-2xl p-6 sm:p-8 text-center bg-white/60 space-y-3 max-w-xl mx-auto">
                    <div className="w-14 h-14 bg-amber-100 border-2 border-black rounded-2xl flex items-center justify-center mx-auto text-accent shadow-xs">
                      <BookOpen size={28} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="text-sm sm:text-base font-black uppercase italic text-black">
                        {language === 'he' ? "הספרייה עדיין ריקה" : "Your Bookshelf is Empty"}
                      </h4>
                      <p className="text-xs font-semibold opacity-70 max-w-sm mx-auto">
                        {language === 'he' 
                          ? "צרו את הקומיקס הראשון שלכם! כל ספר שתצרו יישמר כאן אוטומטית לקריאה חוזרת והקרנה קולית בכל עת."
                          : "Create your first comic! Every adventure you illustrate is saved here automatically for replay anytime."}
                      </p>
                    </div>
                    <button 
                      onClick={() => setStep('story')}
                      className="bg-black text-accent px-6 py-2.5 rounded-full text-xs font-black uppercase italic hover:scale-105 active:scale-95 transition-transform shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] border border-black cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <Sparkles size={14} />
                      <span>{language === 'he' ? "צור קומיקס ראשון עכשיו! 🚀" : "Create First Comic Now! 🚀"}</span>
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {step === 'story' && (
            <motion.div 
              key="story"
              initial={{ opacity: 0, x: isRTL ? -50 : 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isRTL ? 50 : -50 }}
              className="space-y-4 max-w-4xl mx-auto"
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="bg-black text-accent p-2.5 rounded-xl shrink-0"><BookOpen size={24} /></div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-black uppercase italic">{t.steps.story}</h3>
                  <p className="opacity-80 text-xs sm:text-sm">{t.storyP}</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-bold uppercase opacity-80 flex items-center gap-1">
                  <Sparkles size={14} className="text-amber-300" />
                  {language === 'he' ? "השראות ורעיונות לסיפור:" : language === 'fr' ? "Inspirations d'histoires :" : "Story Inspirations:"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3">
                {(t.inspirations as any[]).map((insp, i) => (
                  <button 
                    key={i}
                    onClick={() => setStoryText(insp.story)}
                    dir={isRTL ? "rtl" : "ltr"}
                    className={cn(
                      "bg-white/10 border-2 border-black p-2.5 rounded-xl hover:bg-white/20 transition-all group active:scale-98",
                      isRTL ? "text-right" : "text-left"
                    )}
                  >
                    <h4 className="font-black uppercase text-xs mb-0.5 group-hover:text-white transition-colors">{insp.title}</h4>
                    <p className="text-[11px] opacity-70 line-clamp-2 leading-tight">{insp.description}</p>
                  </button>
                ))}
              </div>

              <textarea 
                value={storyText}
                onChange={(e) => setStoryText(e.target.value)}
                placeholder={t.placeholderStory}
                dir={isRTL ? "rtl" : "ltr"}
                className={cn(
                  "w-full h-36 sm:h-44 bg-white border-3 sm:border-4 border-black p-4 rounded-2xl sm:rounded-3xl text-sm sm:text-base font-medium shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] focus:outline-none placeholder:opacity-30",
                  isRTL && "text-right"
                )}
              />

              <div className="flex justify-between items-center pt-2">
                <button onClick={() => setStep('landing')} className="flex items-center gap-1.5 text-xs font-bold uppercase hover:underline">{isRTL ? <ArrowRight size={16} /> : <ArrowLeft size={16} />} {t.back}</button>
                <button 
                  disabled={!storyText.trim()}
                  onClick={() => setStep('casting')}
                  className="bg-black text-accent px-6 py-2.5 sm:px-8 sm:py-3 rounded-full text-xs sm:text-sm font-black uppercase italic flex items-center gap-2 disabled:opacity-30 hover:scale-105 active:scale-95 transition-transform shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                >
                  {t.nextHero} {isRTL ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
                </button>
              </div>
            </motion.div>
          )}

          {step === 'casting' && (
            <motion.div 
              key="casting"
              initial={{ opacity: 0, x: isRTL ? -50 : 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isRTL ? 50 : -50 }}
              className="space-y-2.5 max-w-4xl mx-auto"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 sm:mb-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="bg-black text-accent p-2 rounded-xl shrink-0"><Camera size={20} /></div>
                  <div>
                    <h3 className="text-lg sm:text-xl font-black uppercase italic leading-none">{t.steps.casting}</h3>
                    <p className="opacity-80 text-xs">{t.castingP}</p>
                  </div>
                </div>
                <button 
                  onClick={addCharacter}
                  className="bg-black text-white px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase italic flex items-center gap-1.5 hover:scale-105 active:scale-95 transition-transform self-start shrink-0 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                >
                  <Sparkles size={13} /> {t.addCharacter}
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {/* Character List */}
                <div className="space-y-2 max-h-[340px] md:max-h-[460px] overflow-y-auto pr-1 scrollbar-hide">
                  {characters.map((char, idx) => (
                    <div 
                      key={idx}
                      onClick={() => setEditingCharIndex(idx)}
                      className={cn(
                        "p-2 sm:p-2.5 rounded-xl border-2 sm:border-3 transition-all cursor-pointer flex items-center gap-2.5",
                        editingCharIndex === idx 
                          ? "bg-black text-accent border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]" 
                          : "bg-white border-black hover:border-accent shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                      )}
                    >
                      <div className="w-10 h-10 rounded-lg bg-gray-100 border-2 border-black overflow-hidden flex-shrink-0">
                        {char.drawnPortraitUrl ? (
                          <img src={char.drawnPortraitUrl} alt={char.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        ) : char.photoUrls && char.photoUrls.length > 0 ? (
                          <img src={char.photoUrls[0]} alt={char.name} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center opacity-20"><Camera size={16} /></div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-[9px] font-black uppercase opacity-60">{(t.roles as any)[char.role]}</div>
                        <div className="font-black text-sm sm:text-base leading-tight uppercase italic break-words">{char.name || "Untitled Hero"}</div>
                      </div>
                      {characters.length > 1 && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); removeCharacter(idx); }}
                          className="p-1 opacity-40 hover:opacity-100 hover:text-red-500 transition-all shrink-0"
                        >
                          <RotateCcw size={14} className="rotate-45" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Editor */}
                {editingCharIndex !== null && characters[editingCharIndex] && (
                  <motion.div 
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white border-2 sm:border-3 border-black p-3 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] md:sticky md:top-2"
                  >
                    <div className="space-y-2 mb-2">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-black uppercase italic opacity-60">{t.labels.library}</label>
                        <div className="flex gap-1">
                          <button 
                            onClick={() => setShowCamera(true)}
                            className="text-[9px] bg-black text-white px-2 py-0.5 rounded-lg font-bold uppercase flex items-center gap-1 active:scale-95"
                          >
                            <Camera size={10} /> {t.takePhoto}
                          </button>
                          <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="text-[9px] bg-black text-white px-2 py-0.5 rounded-lg font-bold uppercase flex items-center gap-1 active:scale-95"
                          >
                            <Upload size={10} /> {t.labels.upload}
                          </button>
                        </div>
                      </div>

                      {/* Photo Library / Pool */}
                      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide min-h-[44px]">
                        <div 
                          onClick={() => fileInputRef.current?.click()}
                          className="w-9 h-12 border-2 border-dashed border-black/30 bg-gray-50 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-black/5 flex-shrink-0"
                          title={t.labels.upload}
                        >
                          <Upload size={11} className="opacity-40" />
                          <span className="text-[7px] font-bold opacity-40 uppercase mt-0.5">New</span>
                        </div>
                        {photoPool.map((url, i) => {
                          const isAssigned = characters[editingCharIndex].photoUrls?.includes(url);
                          return (
                            <div 
                              key={i}
                              onClick={() => togglePhotoForCharacter(editingCharIndex, url)}
                              className={cn(
                                "relative w-9 h-12 rounded-lg border-2 overflow-hidden flex-shrink-0 cursor-pointer transition-transform hover:scale-105",
                                isAssigned ? "border-accent ring-2 ring-accent ring-offset-1" : "border-black/10"
                              )}
                            >
                              <img src={url} className="w-full h-full object-cover" alt="Library" />
                              {isAssigned && (
                                <div className="absolute inset-0 bg-accent/20 flex items-center justify-center">
                                  <Sparkles size={10} className="text-white" />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                      <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handlePhotoUpload} 
                        className="hidden" 
                        accept="image/*" 
                      />
                    </div>

                    {/* Photo (LEFT) + AI Avatar (RIGHT) — always LTR so sides never swap in Hebrew */}
                    <div className="grid grid-cols-2 gap-2 mb-2" dir="ltr">
                      {/* LEFT: Uploaded reference photo */}
                      <div className="h-24 sm:h-28 bg-gray-50 border-2 border-black rounded-lg overflow-hidden flex flex-col items-center justify-center relative">
                        <div className="absolute top-1 left-1 bg-black text-white px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider z-10">
                          {language === 'he' ? "1. תמונה" : "1. Photo"}
                        </div>
                        {characters[editingCharIndex].photoUrls && characters[editingCharIndex].photoUrls.length > 0 ? (
                          <>
                            <img 
                              src={characters[editingCharIndex].photoUrls[0]} 
                              alt="Reference Photo" 
                              className="w-full h-full object-contain bg-neutral-100" 
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCharacters(prev => {
                                  const n = [...prev];
                                  n[editingCharIndex] = {
                                    ...n[editingCharIndex],
                                    photoUrls: [],
                                    drawnPortraitUrl: undefined,
                                  };
                                  return n;
                                });
                              }}
                              className="absolute top-1 right-1 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 border border-black z-20 hover:scale-110 active:scale-95 transition-all shadow-sm flex items-center justify-center cursor-pointer"
                              title="Remove photo"
                            >
                              <Trash2 size={10} />
                            </button>
                          </>
                        ) : (
                          <div className="text-center opacity-30 p-1">
                            <Camera size={16} className="mx-auto mb-0.5" />
                            <p className="font-bold text-[8px] uppercase">
                              {language === 'he' ? "הוסף תמונה" : "Add Photo"}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* RIGHT: Generated AI Avatar (replaced on every Redraw) */}
                      <div className="h-24 sm:h-28 bg-gray-100 border-2 border-black rounded-lg overflow-hidden flex flex-col items-center justify-center relative">
                        <div className="absolute top-1 left-1 bg-[#FF6321] text-white px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider z-10">
                          {language === 'he' ? "2. אווטאר AI" : "2. AI Avatar"}
                        </div>
                        {characters[editingCharIndex].drawnPortraitUrl ? (
                          <img 
                            key={`avatar-${editingCharIndex}-${characters[editingCharIndex].drawnPortraitUrl.length}`}
                            src={characters[editingCharIndex].drawnPortraitUrl} 
                            alt="AI Avatar" 
                            referrerPolicy="no-referrer"
                            onClick={() => setZoomedBoardUrl(characters[editingCharIndex].drawnPortraitUrl || null)}
                            className="w-full h-full object-contain bg-neutral-100 animate-fade-in cursor-zoom-in"
                            onError={() => {
                              console.error("Avatar image failed to display");
                              setCharacters(prev => prev.map((c, idx) =>
                                idx === editingCharIndex
                                  ? { ...c, drawnPortraitUrl: undefined }
                                  : c
                              ));
                            }}
                          />
                        ) : !isDrawnPortraitGenerating ? (
                          <div className="flex flex-col items-center gap-1 opacity-40 p-1">
                            <Palette size={16} className="text-accent" />
                            <p className="font-bold text-[8px] uppercase text-center">
                              {language === 'he' ? "לחץ צייר אווטאר" : "Click Render Avatar"}
                            </p>
                          </div>
                        ) : null}

                        {isDrawnPortraitGenerating && (
                          <div className="absolute inset-0 z-20 bg-white/85 flex flex-col items-center justify-center gap-1">
                            <Loader2 className="animate-spin text-accent" size={20} />
                            <p className="font-black text-[9px] uppercase animate-pulse text-black">
                              {language === 'he' ? "מצייר אווטאר..." : "Drawing avatar..."}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Dual Fast Avatar Buttons: Instant (<0.1s) + 1-Step AI (~3s) */}
                    <div className="grid grid-cols-2 gap-1.5 mb-2">
                      <button
                        type="button"
                        disabled={!characters[editingCharIndex].photoUrls?.length}
                        onClick={() => drawInstantComicAvatarOnDemand(editingCharIndex)}
                        className="bg-emerald-400 hover:bg-emerald-500 active:scale-[0.98] disabled:opacity-35 text-black border-2 border-black py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-xl font-black uppercase text-[10px] sm:text-xs tracking-wide transition-all shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation select-none"
                        title={language === 'he' ? 'הפיכת התמונה לאווטאר קומיקס מיידית (ללא המתנה)' : 'Instant comic-book filter from photo (0.1s)'}
                      >
                        <span className="text-sm">⚡</span>
                        <span>{language === 'he' ? "אווטאר מיידי (0.1 שנ׳)" : "Instant Avatar"}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isDrawnPortraitGenerating}
                        onClick={() => drawCharacterPortraitOnDemand(editingCharIndex)}
                        className="bg-gradient-to-r from-[#FF6321] to-amber-500 hover:scale-[1.01] active:scale-[0.98] disabled:opacity-40 text-black border-2 border-black py-1.5 sm:py-2 px-2 sm:px-2.5 rounded-xl font-black uppercase text-[10px] sm:text-xs tracking-wide transition-all shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation select-none"
                        title={language === 'he' ? 'ציור אווטאר AI בצעד אחד מהיר ישירות מהתמונה' : 'Single-step direct AI avatar generation'}
                      >
                        {isDrawnPortraitGenerating ? (
                          <>
                            <Loader2 size={12} className="animate-spin" />
                            <span>{language === 'he' ? "מצייר..." : "Drawing..."}</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={12} className="animate-pulse" />
                            <span>
                              {characters[editingCharIndex].drawnPortraitUrl 
                                ? (language === 'he' ? "🎨 ציור AI מחדש" : "🎨 AI Redraw")
                                : (language === 'he' ? "✨ ציור AI מהיר" : "✨ Fast AI Avatar")}
                            </span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Form Fields */}
                    <div className={cn("space-y-1.5", isRTL ? "text-right" : "text-left")} dir={isRTL ? "rtl" : "ltr"}>
                      <div>
                        <label className="block text-[9px] font-black uppercase italic mb-0.5 opacity-60">{t.labels.role}</label>
                        <select 
                          value={characters[editingCharIndex].role}
                          onChange={(e) => setCharacters(prev => {
                            const n = [...prev];
                            n[editingCharIndex] = { ...n[editingCharIndex], role: e.target.value as any };
                            return n;
                          })}
                          dir={isRTL ? "rtl" : "ltr"}
                          className={cn(
                            "w-full bg-gray-50 border-2 border-black p-1.5 rounded-lg font-bold text-xs focus:outline-none",
                            isRTL && "text-right"
                          )}
                        >
                          <option value="protagonist">{(t.roles as any).protagonist}</option>
                          <option value="helper">{(t.roles as any).helper}</option>
                          <option value="antagonist">{(t.roles as any).antagonist}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[9px] font-black uppercase italic mb-0.5 opacity-60">{t.labels.name}</label>
                        <input 
                          type="text" 
                          value={characters[editingCharIndex].name}
                          onChange={(e) => setCharacters(prev => {
                            const n = [...prev];
                            n[editingCharIndex] = { ...n[editingCharIndex], name: e.target.value };
                            return n;
                          })}
                          placeholder={t.placeholderName}
                          dir={isRTL ? "rtl" : "ltr"}
                          className={cn(
                            "w-full bg-gray-50 border-2 border-black p-1.5 rounded-lg font-bold text-xs focus:outline-none",
                            isRTL && "text-right"
                          )}
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-black uppercase italic mb-0.5 opacity-60">{t.labels.traits}</label>
                        <textarea 
                          value={characters[editingCharIndex].description}
                          onChange={(e) => setCharacters(prev => {
                            const n = [...prev];
                            n[editingCharIndex] = { ...n[editingCharIndex], description: e.target.value };
                            return n;
                          })}
                          placeholder={t.placeholderTraits}
                          dir={isRTL ? "rtl" : "ltr"}
                          className={cn(
                            "w-full bg-gray-50 border-2 border-black p-1.5 rounded-lg font-medium text-xs focus:outline-none h-12",
                            isRTL && "text-right"
                          )}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              <div className="flex justify-between items-center pt-2">
                <button onClick={() => setStep('story')} className="flex items-center gap-1.5 text-xs font-bold uppercase hover:underline">{isRTL ? <ArrowRight size={16} /> : <ArrowLeft size={16} />} {t.back}</button>
                <button 
                  disabled={!isCastingValid}
                  onClick={() => setStep('layout')}
                  className="bg-black text-accent px-5 py-2 sm:px-6 sm:py-2.5 rounded-full text-xs sm:text-sm font-black uppercase italic flex items-center gap-2 disabled:opacity-30 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:scale-105 active:scale-95 transition-transform"
                >
                  {t.nextLayout} {isRTL ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
                </button>
              </div>
            </motion.div>
          )}

          {step === 'layout' && (
            <motion.div 
              key="layout"
              initial={{ opacity: 0, x: isRTL ? -50 : 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isRTL ? 50 : -50 }}
              className="space-y-2 text-center max-w-4xl mx-auto"
            >
              {/* Step 3 Header Banner (Matching Step 1 & Step 2) */}
              <div className={cn("flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 sm:mb-2.5", isRTL ? "text-right" : "text-left")} dir={isRTL ? "rtl" : "ltr"}>
                <div className="flex items-center gap-2.5">
                  <div className="bg-black text-accent p-2 rounded-xl shrink-0"><Layout size={20} /></div>
                  <div>
                    <h3 className="text-lg sm:text-xl font-black uppercase italic leading-none">{t.steps.layout}</h3>
                    <p className="opacity-80 text-xs">{t.layoutP}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setStep('story')}
                  className="flex items-center gap-1 text-[10px] font-black uppercase px-2.5 py-1 bg-black/5 hover:bg-black/10 rounded-full text-black border border-black/15 transition-all active:scale-95 cursor-pointer self-start sm:self-auto shrink-0"
                >
                  <RotateCcw size={11} /> {t.newStory}
                </button>
              </div>

              {/* Top Row: Panel Count + Voice Narrator in one compact responsive bar */}
              <div className="flex flex-col md:flex-row items-center justify-between gap-2 bg-white/70 border-2 border-black rounded-xl p-2 sm:p-2.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                {/* Panel Count selector */}
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-1 sm:gap-1.5 w-full md:w-auto">
                  <span className="text-[10px] sm:text-xs font-black uppercase italic px-1 shrink-0">{t.labels.panels}:</span>
                  <div className="flex items-center gap-1 flex-wrap justify-center">
                    {[2, 4, 8, 16, 32, 64].map((num) => (
                      <button 
                        key={num}
                        onClick={() => setLayout(num)}
                        className={cn(
                          "bg-white border-2 border-black py-0.5 px-1.5 sm:px-2 rounded-md transition-all flex items-center justify-center active:scale-95 cursor-pointer text-xs font-black",
                          layout === num ? "bg-black text-accent" : "hover:bg-black/5"
                        )}
                      >
                        {num}
                      </button>
                    ))}
                    <input 
                      type="number"
                      min="2"
                      max="128"
                      value={layout}
                      onChange={(e) => setLayout(Math.min(128, Math.max(2, parseInt(e.target.value) || 2)))}
                      title={t.customCount}
                      className="w-12 bg-white border-2 border-black py-0.5 px-1 rounded-md text-center text-xs font-black focus:outline-none"
                    />
                  </div>
                </div>

                {/* Voice narrator and gender selector with instant audio preview on tap/click */}
                <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 w-full md:w-auto">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[10px] sm:text-xs font-black uppercase italic px-0.5 shrink-0">{t.voiceNarrator}:</span>

                    {/* Gender Selector: Man / Woman */}
                    <div className="inline-flex rounded-lg border-2 border-black p-0.5 bg-black/5 gap-0.5 shadow-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setVoiceGender('male');
                          const targetPersona = voicePersona === 'grandma' ? 'grandpa' : voicePersona;
                          if (targetPersona !== voicePersona) setVoicePersona(targetPersona);
                          previewVoicePersona(targetPersona, language, undefined, 'male');
                        }}
                        className={cn(
                          "px-2 py-0.5 rounded-md font-black uppercase text-[10px] flex items-center gap-1 transition-all cursor-pointer select-none",
                          voiceGender === 'male'
                            ? "bg-black text-accent shadow-xs scale-102"
                            : "text-black/70 hover:text-black hover:bg-black/5"
                        )}
                        title={language === 'he' ? "קול גבר / מספר" : "Male Voice"}
                      >
                        <span>👨</span>
                        <span>{t.genderMale}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setVoiceGender('female');
                          const targetPersona = voicePersona === 'grandpa' ? 'grandma' : voicePersona;
                          if (targetPersona !== voicePersona) setVoicePersona(targetPersona);
                          previewVoicePersona(targetPersona, language, undefined, 'female');
                        }}
                        className={cn(
                          "px-2 py-0.5 rounded-md font-black uppercase text-[10px] flex items-center gap-1 transition-all cursor-pointer select-none",
                          voiceGender === 'female'
                            ? "bg-black text-accent shadow-xs scale-102"
                            : "text-black/70 hover:text-black hover:bg-black/5"
                        )}
                        title={language === 'he' ? "קול אישה / מספרת" : "Female Voice"}
                      >
                        <span>👩</span>
                        <span>{t.genderFemale}</span>
                      </button>
                    </div>
                  </div>

                  {/* Persona Buttons: Storyteller, Child, Grandpa (Old Man), Grandma, Hero, Villain */}
                  <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
                    {[
                      { id: 'storyteller', name: t.voices.storyteller, icon: voiceGender === 'female' ? '👩‍🏫' : '📖' },
                      { id: 'child', name: t.voices.child, icon: '✨' },
                      { id: 'grandpa', name: t.voices.grandpa || (language === 'he' ? 'סבא' : 'Grandpa'), icon: '👴' },
                      { id: 'grandma', name: t.voices.grandma || (language === 'he' ? 'סבתא' : 'Grandma'), icon: '👵' },
                      { id: 'hero', name: t.voices.hero, icon: '🦸' },
                      { id: 'villain', name: t.voices.villain, icon: '🦹' }
                    ].map((voice) => {
                      const isSelected = 
                        voicePersona === voice.id || 
                        (voice.id === 'grandpa' && voicePersona === 'grandparent' && voiceGender === 'male') ||
                        (voice.id === 'grandma' && voicePersona === 'grandparent' && voiceGender === 'female');
                      return (
                        <button
                          key={voice.id}
                          type="button"
                          onClick={() => {
                            const nextPersona = voice.id as VoicePersona;
                            const nextGender = voice.id === 'grandpa' ? 'male' : voice.id === 'grandma' ? 'female' : voiceGender;
                            setVoicePersona(nextPersona);
                            if (nextGender !== voiceGender) setVoiceGender(nextGender);
                            previewVoicePersona(nextPersona, language, undefined, nextGender);
                          }}
                          className={cn(
                            "px-2 sm:px-2.5 py-1 border-2 rounded-lg font-black uppercase italic text-[9px] sm:text-[10px] transition-all cursor-pointer active:scale-95 flex items-center gap-1 touch-manipulation select-none shadow-xs",
                            isSelected 
                              ? "bg-black text-accent border-black ring-2 ring-accent scale-102" 
                              : "bg-white border-black/20 hover:border-black hover:bg-black/5"
                          )}
                          title={language === 'he' ? `לחץ להאזנה לקול של ${voice.name}` : `Click to hear sample of ${voice.name}`}
                        >
                          <span className="text-xs">{voice.icon}</span>
                          <span>{voice.name}</span>
                          {isSelected && (
                            <Volume2 size={11} className="animate-pulse text-accent ml-0.5 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Art Style selection header & responsive grid (2-cols on mobile, up to 6 on desktop) */}
              <div className="space-y-1">
                <div className={cn("flex items-center max-w-4xl mx-auto px-1", isRTL ? "justify-start" : "justify-start")}>
                  <h4 className="text-xs sm:text-sm font-black uppercase italic">{t.artStyle}</h4>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 max-w-4xl mx-auto">
                  {[
                    { id: 'vibrant', name: t.styles.vibrant, color: '#FFB800', preview: '/style-samples/vibrant.png' },
                    { id: 'colorful', name: t.styles.colorful, color: 'rainbow', preview: '/style-samples/colorful.png' },
                    { id: 'sketched', name: t.styles.sketched, color: '#9CA3AF', preview: '/style-samples/sketched.png' },
                    { id: 'watercolor', name: t.styles.watercolor, color: '#60A5FA', preview: '/style-samples/watercolor.png' },
                    { id: 'noir', name: t.styles.noir, color: '#111827', preview: '/style-samples/noir.png' },
                    { id: 'classic-golden-age', name: t.styles.classicGoldenAge, color: '#F97316', preview: '/style-samples/classic-golden-age.png' },
                    { id: 'manga', name: t.styles.manga, color: '#A855F7', preview: '/style-samples/manga.png' },
                    { id: 'tintin', name: t.styles.tintin, color: '#3B82F6', preview: '/style-samples/tintin.png' },
                    { id: 'asterix', name: t.styles.asterix, color: '#10B981', preview: '/style-samples/asterix.png' },
                    { id: 'marvel', name: t.styles.marvel, color: '#EF4444', preview: '/style-samples/marvel.png' },
                    { id: 'dc', name: t.styles.dc, color: '#1D4ED8', preview: '/style-samples/dc.png' }
                  ].map((style) => (
                    <button
                      key={style.id}
                      onClick={() => setArtStyle(style.id as ArtStyle)}
                      className={cn(
                        "relative group p-0 border-2 rounded-2xl transition-all aspect-square flex flex-col items-center justify-center text-center overflow-hidden active:scale-95 duration-200 cursor-pointer shadow-xs",
                        artStyle === style.id 
                          ? "border-black -translate-y-0.5 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] ring-2 ring-black" 
                          : "border-black/20 hover:border-black hover:-translate-y-0.5 shadow-[1px_1px_0px_0px_rgba(0,0,0,0.06)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                      )}
                      style={artStyle === style.id ? { borderColor: style.color === 'rainbow' ? '#FF6321' : style.color } : {}}
                    >
                      <img 
                        src={`${style.preview}?v=${BUILD_NUMBER}`} 
                        alt={style.name}
                        className={cn(
                          "absolute inset-0 w-full h-full object-cover transition-all duration-300",
                          artStyle === style.id ? "scale-105 opacity-100 contrast-105 saturate-105" : "scale-100 opacity-90 group-hover:scale-105 group-hover:opacity-100"
                        )}
                      />
                      <div className={cn(
                        "absolute inset-x-0 bottom-0 p-1.5 pt-2.5 transition-all duration-200 z-10",
                        isRTL ? "text-right" : "text-left",
                        artStyle === style.id 
                          ? "bg-gradient-to-t from-black/95 via-black/70 to-transparent" 
                          : "bg-gradient-to-t from-black/85 via-black/45 to-transparent"
                      )}>
                        <span className="font-black uppercase italic text-[11px] leading-tight block text-white drop-shadow-md break-words">{style.name}</span>
                        <span className="text-[8px] font-bold opacity-90 block text-white uppercase tracking-wider leading-tight truncate">{(t.styleDescriptions as any)[style.id]}</span>
                      </div>
                      
                      {artStyle === style.id && (
                        <motion.div 
                          layoutId="style-sparkle"
                          className="absolute top-1.5 right-1.5 z-20"
                        >
                          <div className={cn(
                            "p-1 rounded-md shadow-sm border border-black/10",
                            accentColor === 'rainbow' || style.color === 'rainbow' ? "animate-rainbow text-white" : "bg-accent text-black"
                          )}>
                            <Sparkles size={10} className="animate-pulse" />
                          </div>
                        </motion.div>
                      )}
                    </button>
                  ))}
                </div>

                {/* Art Style Detail Spotlight Card + Generate Button in one compact bar */}
                {(() => {
                  const currentStyleObj = [
                    { id: 'vibrant', ai: '/style-samples/vibrant.png' },
                    { id: 'colorful', ai: '/style-samples/colorful.png' },
                    { id: 'sketched', ai: '/style-samples/sketched.png' },
                    { id: 'watercolor', ai: '/style-samples/watercolor.png' },
                    { id: 'noir', ai: '/style-samples/noir.png' },
                    { id: 'classic-golden-age', ai: '/style-samples/classic-golden-age.png' },
                    { id: 'manga', ai: '/style-samples/manga.png' },
                    { id: 'tintin', ai: '/style-samples/tintin.png' },
                    { id: 'asterix', ai: '/style-samples/asterix.png' },
                    { id: 'marvel', ai: '/style-samples/marvel.png' },
                    { id: 'dc', ai: '/style-samples/dc.png' }
                  ].find((s) => s.id === artStyle);

                  const details = (t.styleDetails as any)?.[artStyle] || { features: [], bio: "" };
                  const name = (t.styles as any)?.[artStyle] || artStyle;

                  return (
                    <motion.div 
                      key={artStyle}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "p-2 bg-white border-2 border-black rounded-xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] flex flex-col sm:flex-row gap-2 items-center max-w-4xl mx-auto transition-all",
                        isRTL && "sm:flex-row-reverse text-right"
                      )}
                      dir={isRTL ? "rtl" : "ltr"}
                    >
                      {/* Single Authentic Style Example Preview (Click to Zoom) */}
                      <div className="shrink-0">
                        <div
                          onClick={() => currentStyleObj?.ai && setZoomedBoardUrl(`${currentStyleObj.ai}?v=${BUILD_NUMBER}`)}
                          className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden border-2 border-black relative bg-neutral-100 cursor-zoom-in shadow-xs group/thumb"
                          title={language === 'he' ? 'דוגמת סגנון מלאה (לחץ להגדלה)' : 'Full Art Style Sample (Click to zoom)'}
                        >
                          <img 
                            src={`${currentStyleObj?.ai}?v=${BUILD_NUMBER}`} 
                            alt={`${name} art style example`}
                            className="w-full h-full object-cover group-hover/thumb:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover/thumb:bg-black/10 transition-colors" />
                        </div>
                      </div>
                      <div className={cn("flex-1 min-w-0 space-y-0.5", isRTL ? "text-right" : "text-left")}>
                        <div className={cn("space-y-0.5", isRTL && "text-right")}>
                          <div className={cn("flex items-center gap-1.5 flex-wrap", isRTL && "justify-start flex-row-reverse")}>
                            <h5 className="font-black text-xs sm:text-sm uppercase italic text-black tracking-tight">{name}</h5>
                            <span className="text-[8px] font-black uppercase px-1.5 py-0.5 bg-accent text-black rounded border border-black inline-block shrink-0 leading-none">
                              {(t.styleDescriptions as any)?.[artStyle] || ""}
                            </span>
                          </div>
                          <p className="text-[10px] text-black/80 leading-tight font-medium line-clamp-1">{details.bio}</p>
                        </div>
                      </div>
                    </motion.div>
                  );
                })()}
              </div>

              {/* Step 3 Clear Forward & Backward Navigation Bar (Matching Step 1 & Step 2) */}
              {!storyText.trim() && (
                <div 
                  className={cn(
                    "bg-amber-100 border-2 border-amber-500 text-amber-950 p-2.5 rounded-xl text-xs font-bold flex items-center justify-between gap-2 max-w-4xl mx-auto shadow-xs",
                    isRTL ? "text-right flex-row-reverse" : "text-left"
                  )}
                  dir={isRTL ? "rtl" : "ltr"}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-base shrink-0">⚠️</span>
                    <span>
                      {language === 'he' 
                        ? "טקסט הסיפור ריק! אנא לחצו כדי לעבור לשלב 1 (סיפור) ולכתוב או לבחור השראה." 
                        : "Story text is empty! Please write or pick a story idea in Step 1."}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep('story')}
                    className="px-3 py-1 bg-black text-accent text-[11px] font-black uppercase rounded-lg shrink-0 cursor-pointer hover:scale-105 active:scale-95 transition-transform"
                  >
                    {language === 'he' ? "עבור לשלב 1 ➔" : "Go to Step 1 ➔"}
                  </button>
                </div>
              )}

              <div className="flex justify-between items-center pt-2 max-w-4xl mx-auto">
                <button 
                  onClick={() => setStep('casting')} 
                  className="flex items-center gap-1.5 text-xs font-bold uppercase hover:underline cursor-pointer"
                >
                  {isRTL ? <ArrowRight size={16} /> : <ArrowLeft size={16} />} 
                  {t.back}
                </button>
                <button 
                  disabled={!storyText.trim() || isGenerating}
                  onClick={startGeneration}
                  className={cn(
                    "bg-black text-accent px-6 py-2 sm:px-7 sm:py-2.5 rounded-full text-xs sm:text-sm font-black uppercase italic flex items-center gap-2 hover:scale-105 active:scale-95 transition-transform shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer",
                    (!storyText.trim() || isGenerating) && "opacity-40 cursor-not-allowed hover:scale-100"
                  )}
                  title={!storyText.trim() ? (language === 'he' ? "יש לכתוב סיפור בשלב 1 תחילה" : "Please enter a story in Step 1 first") : ""}
                >
                  <span>{t.generateComic}</span>
                  <Sparkles size={14} />
                  {isRTL ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
                </button>
              </div>
            </motion.div>
          )}

          {step === 'generating' && (
            <motion.div 
              key="generating"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center space-y-12 py-12"
            >
              {generationError ? (() => {
                const isQuotaExceeded = generationError.toLowerCase().includes('quota') ||
                  generationError.toLowerCase().includes('rate limit') ||
                  generationError.toLowerCase().includes('limit exceeded') ||
                  generationError.toLowerCase().includes('429') ||
                  generationError.toLowerCase().includes('resource_exhausted') ||
                  generationError.toLowerCase().includes('busy') ||
                  generationError.toLowerCase().includes('speed-limit');

                if (isQuotaExceeded) {
                  return (
                    <div className="max-w-xl mx-auto p-8 bg-gradient-to-br from-amber-50 to-orange-50/30 border-4 border-black rounded-[2.5rem] space-y-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] text-right">
                      <div className="flex items-center gap-4 border-b-3 border-black pb-4">
                        <div className="w-14 h-14 bg-amber-400 rounded-2xl flex items-center justify-center text-black border-3 border-black shrink-0 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                          <AlertCircle size={28} />
                        </div>
                        <div className="text-right">
                          <h4 className="text-[10px] font-black uppercase tracking-wider text-amber-800">
                            {language === 'he' ? "קצב עבודה נסיוני" : "DEVELOPMENT RATE LIMITER"}
                          </h4>
                          <h3 className="text-xl font-black uppercase text-black leading-tight">
                            {language === 'he' ? "הגענו למגבלת המהירות החינמית של גוגל" : "Google API Speed-Limit Throttle"}
                          </h3>
                        </div>
                      </div>

                      <div className="space-y-4 text-xs lg:text-sm font-bold text-gray-800 leading-relaxed text-right font-sans">
                        <p>
                          {language === 'he' 
                            ? "אל דאגה! האפליקציה שלך פותחה ועובדת ברמה מקצועית ותעשייתית מלאה. כרגע מופעל מפתח הדגמה חינמי של Google AI Studio עבור תהליך הפיתוח."
                            : "Don't fret! Your application is fully production-grade and enterprise-ready. It currently runs on a shared, free-tier Google AI Studio API key used during development."}
                        </p>
                        <p className="bg-white/95 p-4 border-2 border-black rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                          {language === 'he'
                            ? "גוגל מקציבה קצב של עד 15 איורים בדקה למשתפי בדיקות חינמיים עקב עומסי שרת חריגים. יצירת לוחות ואיורי קומיקס מרובים בבת אחת מפעילה את מנגנון האבטחה הזמני של החשבון המשותף."
                            : "The free trial key is capped at 15 panel generations per minute. Sketching multiple high-definition comic scenes consecutively is triggering Google's temporary safety buffer."}
                        </p>
                      </div>

                      {/* Cool Auto Countdown Retry Widget */}
                      <div className="bg-black text-white p-5 rounded-2xl border-3 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,0.15)] flex flex-col items-center justify-center text-center space-y-3">
                        {quotaCountdown !== null ? (
                          <div className="space-y-1">
                            <span className="block text-amber-400 font-black text-3xl uppercase tracking-widest animate-pulse">
                              {quotaCountdown}
                            </span>
                            <span className="text-xs font-bold uppercase tracking-wider block opacity-80">
                              {language === 'he' ? "המשך יצירה אוטומטי יופעל בעוד מספר שניות..." : "Resubmitting request automatically..."}
                            </span>
                          </div>
                        ) : (
                          <div className="w-full space-y-2">
                            <span className="text-xs font-black uppercase block text-amber-300">
                              {language === 'he' ? "מנגנון צינון מופעל במכשיר שלכם" : "COOLDOWN MECHANISM READY"}
                            </span>
                            <button
                              onClick={() => setQuotaCountdown(15)}
                              className="px-6 py-2.5 bg-amber-400 hover:bg-amber-300 text-black border-2 border-black rounded-xl text-xs font-black uppercase transition-all shadow-md active:translate-y-0.5"
                            >
                              {language === 'he' ? "🚀 הפעל טיימר צינון והמשך אוטומטית (15 ש')" : "🚀 Cool Down and Resume (15s)"}
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="border-t-3 border-dashed border-black/20 pt-4 space-y-3 text-xs leading-normal">
                        <div className="flex gap-2 items-start justify-end">
                          <span className="font-extrabold text-amber-700">💡</span>
                          <span className="text-gray-600 font-medium">
                            {language === 'he' 
                              ? "לשימוש מסחרי ללא מגבלות כלל, מחברים את מפתח ה-API האישי שלכם (Pay-as-you-go) בהגדרות Google Cloud לקצב בלתי מוגבל."
                              : "For production-level scaling, connecting a billing-enabled Pay-As-You-Go API key unlocks instant speeds of over 360 panels/minute with no throttling."}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2 pt-2 justify-end w-full">
                        <button 
                          onClick={() => {
                            setGenerationError(null);
                            startGeneration();
                          }}
                          className="px-6 py-3 bg-black hover:bg-gray-900 text-accent font-black uppercase italic rounded-full text-xs border-2 border-black transition-transform shadow-md"
                        >
                          {language === 'he' ? "🔄 נסה שוב ידנית" : "🔄 Force Retry"}
                        </button>
                        <button 
                          onClick={() => {
                            setGenerationError(null);
                            setIsGenerating(false);
                            setStep('layout');
                          }}
                          className="px-6 py-3 bg-white text-black hover:bg-gray-100 font-black uppercase rounded-full border-2 border-black text-xs transition-colors"
                        >
                          {language === 'he' ? "שנה פורמט / פחות לוחות" : "Fewer Panels"}
                        </button>
                        <button 
                          onClick={() => {
                            setGenerationError(null);
                            setIsGenerating(false);
                            setStep('story');
                          }}
                          className="px-4 py-3 bg-transparent text-gray-500 hover:text-black font-semibold uppercase text-xs transition-colors underline"
                        >
                          {language === 'he' ? "חזור לתחילת סיפור" : "Start Screen"}
                        </button>
                      </div>
                    </div>
                  );
                }

                // If not quota issue, fall back to standard error layout
                return (
                  <div 
                    className={cn(
                      "max-w-md mx-auto p-8 bg-white border-4 border-black rounded-[2rem] space-y-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]",
                      isRTL ? "text-right" : "text-left"
                    )}
                    dir={isRTL ? "rtl" : "ltr"}
                  >
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center text-red-500 border-2 border-black">
                      <AlertCircle size={32} />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-2xl font-black uppercase italic tracking-tight text-red-600">Ah, The Magic Got Sticky!</h3>
                      <p className="text-sm font-bold text-gray-700 leading-relaxed bg-gray-50 p-4 border-2 border-black rounded-xl font-mono text-xs overflow-auto max-h-40">
                        {generationError}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 pt-2">
                      <button 
                        onClick={() => {
                          setGenerationError(null);
                          startGeneration();
                        }}
                        className="w-full bg-black text-accent hover:scale-105 transition-transform font-black uppercase italic py-3 rounded-full text-sm border-2 border-black shadow-md flex items-center justify-center gap-2"
                      >
                        <Sparkles size={16} /> Try Again
                      </button>
                      <button 
                        onClick={() => {
                          setGenerationError(null);
                          setIsGenerating(false);
                          setStep('layout');
                        }}
                        className="w-full bg-white text-black hover:bg-black/5 font-bold uppercase py-2.5 rounded-full border-2 border-black transition-colors text-xs text-center"
                      >
                        Go Back & Change Format
                      </button>
                      <button 
                        onClick={() => {
                          setGenerationError(null);
                          setIsGenerating(false);
                          setStep('story');
                        }}
                        className="w-full bg-transparent text-gray-500 hover:text-black font-semibold uppercase py-1.5 transition-colors text-2xs text-center underline"
                      >
                        Start Over / New Story
                      </button>
                    </div>
                  </div>
                );
              })() : (
                <>
                  <div className="relative mx-auto w-48 h-48">
                    <div className={cn(
                      "absolute inset-0 border-8 border-t-white rounded-full animate-spin",
                      accentColor === 'rainbow' ? "animate-rainbow border-black/20" : "border-black border-t-accent"
                    )} />
                    <div className="absolute inset-4 bg-white border-4 border-black rounded-full flex items-center justify-center shadow-xl">
                      <Sparkles size={64} className="animate-pulse text-accent" />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h3 className={cn(
                      "text-5xl font-black uppercase italic tracking-tighter",
                      accentColor === 'rainbow' && "rainbow-text"
                    )}>{t.steps.generating}</h3>
                    <p className="text-xl font-bold opacity-60 animate-bounce">
                      {t.writingFor.replace('{count}', (comic?.panels.length || layout).toString()).replace('{name}', characters[0]?.name || "your hero")}
                    </p>
                    <div className="max-w-md mx-auto space-y-3 pt-4">
                      <div className="h-6 w-full bg-white border-4 border-black rounded-full overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] relative p-0.5">
                        <motion.div 
                          className={cn(
                            "h-full rounded-full",
                            accentColor === 'rainbow' ? "animate-rainbow" : "bg-accent"
                          )}
                          style={{ width: `${generationProgress}%` }}
                        />
                        <div className="absolute inset-0 bg-[linear-gradient(45deg,rgba(255,255,255,0.25)_25%,transparent_25%,transparent_50%,rgba(255,255,255,0.25)_50%,rgba(255,255,255,0.25)_75%,transparent_75%,transparent)] bg-[length:24px_24px] animate-stripes pointer-events-none opacity-50 mix-blend-overlay" />
                      </div>
                      <div className="flex justify-between text-xs font-black uppercase tracking-wider px-1">
                        <span className="animate-pulse">
                          {generationProgress < 30 
                            ? (language === 'he' ? "בונים עלילה ותסריט..." : language === 'fr' ? "Planification du scénario..." : "Planning storyboard...") 
                            : (language === 'he' ? "מציירים את הקומיקס שלך..." : language === 'fr' ? "Dessin des cases de B.D..." : "Drawing your comic...")}
                        </span>
                        <span>{Math.round(generationProgress)}%</span>
                      </div>
                    </div>
                    
                    {cooldownSeconds !== null && (
                      <div className="max-w-md mx-auto mt-6 p-4 bg-orange-50/90 border-4 border-black rounded-[2rem] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-right space-y-3 animate-fade-in">
                        <div className="flex items-center gap-3 border-b-2 border-black/10 pb-2 justify-end">
                          <span className="text-[10px] font-black uppercase text-orange-850">
                            {language === 'he' ? "קצב עבודה מוגבל - שירות חינמי" : "Rate limit throttle"}
                          </span>
                          <div className="w-5 h-5 bg-amber-400 rounded-lg flex items-center justify-center border-2 border-black">
                            <AlertCircle size={10} className="text-black" />
                          </div>
                        </div>
                        <p className="text-[11px] font-bold text-gray-800 leading-relaxed font-sans text-right">
                          {language === 'he' 
                            ? "הגענו למגבלת קצב זמנית של גוגל. אל דאגה! המערכת תמשיך ליצור את הספר באופן אוטומטי לחלוטין בעוד מספר שניות." 
                            : "Temporary Google API rate boundary reached. Hang tight! The app is automatically resting and will resume generation in a few seconds."}
                        </p>
                        <div className="bg-black text-white p-2.5 rounded-xl border-2 border-black flex items-center justify-between">
                          <span className="text-[9px] font-black uppercase tracking-wider text-amber-400 animate-pulse">
                            {language === 'he' ? "המשך יצירה אוטומטי..." : "Auto-resuming shortly..."}
                          </span>
                          <span className="text-sm font-black text-amber-400 font-mono select-none">
                            {cooldownSeconds}s / {cooldownTotal}s
                          </span>
                        </div>
                        <p className="text-[9px] font-medium text-gray-500 italic text-center">
                          {language === 'he'
                            ? "אין צורך ללחוץ על שום דבר או להתחיל מחדש."
                            : "No need to click anything or start over."}
                        </p>
                      </div>
                    )}
                    
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 10 }}
                      className="pt-8"
                    >
                      <p className="text-xs font-bold opacity-40 mb-4 italic">Taking longer than expected?</p>
                      <div className="flex justify-center gap-3">
                        <button 
                          onClick={() => {
                            setIsGenerating(false);
                            setStep('layout');
                          }}
                          className="text-xs font-bold uppercase border-2 border-black/20 px-4 py-2 rounded-full hover:bg-black/5"
                        >
                          Go Back & Resubmit
                        </button>
                        <button 
                          onClick={() => {
                            setIsGenerating(false);
                            setStep('story');
                          }}
                          className="text-xs font-bold uppercase border-2 border-black/20 px-4 py-2 bg-black text-accent rounded-full hover:scale-105 transition-transform"
                        >
                          Start Over / New Story
                        </button>
                      </div>
                    </motion.div>
                  </div>
                </>
              )}
            </motion.div>
          )}

          {step === 'reader' && comic && (
            <motion.div 
              key="reader"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-3"
            >
              {/* Sleek, Space-Saving Foldable Reader Control Bar */}
              <div className="space-y-1.5 no-print">
                <div className="bg-black text-white px-3 py-2 sm:px-4 sm:py-2.5 rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] border-3 border-black flex flex-col gap-2">
                  
                  {/* Top / Main Single Line: Active Badge + Title + Immediate Playback + Fold/Unfold Toggle */}
                  <div className={cn("flex items-center justify-between gap-2 w-full", isRTL && "flex-row-reverse")}>
                    
                    {/* Story Title & Current Panel Badge */}
                    <div className={cn("flex items-center gap-2 min-w-0 flex-1", isRTL && "flex-row-reverse")}>
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-accent text-black font-mono shrink-0 shadow-xs">
                        {activePanel + 1} / {comic.panels.length}
                      </span>
                      <h3 className="text-xs sm:text-sm font-black uppercase italic truncate text-white drop-shadow-xs">
                        {comic.title}
                      </h3>
                    </div>

                    {/* Quick Reading Actions + Fold/Unfold Button */}
                    <div className={cn("flex items-center gap-1.5 shrink-0", isRTL && "flex-row-reverse")}>
                      {/* Speak Current Page Button */}
                      <button
                        type="button"
                        onClick={() => {
                          if (isMuted) setIsMuted(false);
                          const activeP = comic.panels[activePanel];
                          if (!activeP) return;
                          const fullText = [activeP.caption, activeP.dialogue].filter(Boolean).join('. ');
                          speak(fullText, language, activeP.mood, comic.voicePersona || voicePersona || 'storyteller', undefined, comic.voiceGender || voiceGender || 'male');
                        }}
                        className="flex items-center gap-1 text-[11px] font-black uppercase px-2.5 py-1 rounded-full border-2 border-black bg-[#FFB800] text-black hover:bg-[#E6A600] transition-all shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] cursor-pointer active:scale-95 shrink-0"
                        title={language === 'he' ? "הקרא את העמוד הנוכחי בקול" : "Read current page aloud"}
                      >
                        <Volume2 size={13} />
                        <span className="hidden xs:inline sm:inline">{language === 'he' ? "הקרא" : language === 'fr' ? "Lire" : "Read"}</span>
                      </button>

                      {/* Auto Play Toggle */}
                      <button 
                        onClick={() => {
                          if (isMuted) setIsMuted(false);
                          if (isAutoplay) {
                            stopSpeaking();
                            setIsAutoplay(false);
                          } else {
                            setIsAutoplay(true);
                          }
                        }}
                        className={cn(
                          "flex items-center gap-1 text-[11px] font-black uppercase px-2.5 py-1 rounded-full border-2 border-black transition-all shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] cursor-pointer shrink-0 active:scale-95",
                          isAutoplay 
                            ? "bg-emerald-500 text-black animate-pulse" 
                            : "bg-white text-black hover:bg-neutral-100"
                        )}
                        title={isAutoplay ? (language === 'he' ? "עצור הקראה אוטומטית" : "Stop Autoplay") : (language === 'he' ? "הקראה אוטומטית" : "Autoplay")}
                      >
                        {isAutoplay ? (
                          <>
                            <Pause size={12} fill="currentColor" />
                            <span>{language === 'he' ? "עצור" : language === 'fr' ? "Stop" : "Stop"}</span>
                          </>
                        ) : (
                          <>
                            <Play size={12} fill="currentColor" />
                            <span>{language === 'he' ? "אוטו" : language === 'fr' ? "Auto" : "Auto"}</span>
                          </>
                        )}
                      </button>

                      {/* Fold / Unfold More Controls Trigger */}
                      <button
                        type="button"
                        onClick={() => setIsReaderToolbarExpanded(prev => !prev)}
                        className={cn(
                          "flex items-center gap-1 text-[10px] sm:text-[11px] font-black uppercase px-2.5 py-1 rounded-full border transition-all cursor-pointer shrink-0 active:scale-95",
                          isReaderToolbarExpanded 
                            ? "bg-accent text-black border-accent font-bold" 
                            : "bg-white/15 text-white/90 border-white/20 hover:bg-white/25"
                        )}
                        title={isReaderToolbarExpanded 
                          ? (language === 'he' ? "קפל סרגל כלים" : "Fold Controls") 
                          : (language === 'he' ? "פתח אפשרויות שמירה, ייצוא והדפסה" : "Expand Save, Export & Tools")}
                      >
                        <span>{isReaderToolbarExpanded ? '▴' : '▾'}</span>
                        <span>{isReaderToolbarExpanded 
                          ? (language === 'he' ? "קפל" : "Fold") 
                          : (language === 'he' ? "אפשרויות" : "Tools")}</span>
                      </button>
                    </div>
                  </div>

                  {/* Folded Secondary Actions Drawer (Save, Export, Print, Mute, Animations, Library, New) */}
                  <AnimatePresence>
                    {isReaderToolbarExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.18 }}
                        className="overflow-hidden pt-2 border-t border-white/15"
                      >
                        <div className={cn("flex flex-wrap items-center gap-2", isRTL && "justify-end")}>
                          {/* Save to Library */}
                          <button 
                            onClick={() => saveCurrentStoryToLibrary(false)}
                            className="flex items-center gap-1.5 text-xs font-black uppercase px-3 py-1.5 bg-white text-black rounded-full hover:bg-neutral-100 active:scale-95 transition-all border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer"
                          >
                            <Heart size={13} fill="currentColor" className="text-rose-500" />
                            <span>{language === 'he' ? "שמור בספרייה" : language === 'fr' ? "Sauvegarder" : "Save to Library"}</span>
                          </button>

                          {/* Export & Print Collapsible Trigger Button */}
                          <button 
                            onClick={() => setShowExportPanel(prev => !prev)}
                            className={cn(
                              "flex items-center gap-1.5 text-xs font-black uppercase px-3 py-1.5 rounded-full border-2 transition-all cursor-pointer",
                              showExportPanel
                                ? "bg-accent text-black border-white shadow-[2px_2px_0px_0px_rgba(255,255,255,0.4)]"
                                : "bg-accent text-black border-black hover:brightness-110"
                            )}
                          >
                            <Download size={13} />
                            <span>{language === 'he' ? "ייצוא והדפסה" : language === 'fr' ? "Exporter / Imprimer" : "Export & Print"}</span>
                            <span className="text-[10px]">{showExportPanel ? '▴' : '▾'}</span>
                          </button>

                          {/* Icon-only Mute & Animation Toggles */}
                          <button 
                            onClick={() => {
                              if (!isMuted) stopSpeaking();
                              setIsMuted(!isMuted);
                            }}
                            title={isMuted ? t.unmute : t.mute}
                            className={cn(
                              "p-1.5 rounded-full border transition-all cursor-pointer",
                              isMuted ? "bg-red-500/20 border-red-400/40 text-red-300" : "bg-white/15 border-white/15 text-white hover:bg-white/25"
                            )}
                          >
                            {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                          </button>

                          <button 
                            onClick={() => setEnableAnimations(!enableAnimations)}
                            title={t.toggleAnimations}
                            className={cn(
                              "p-1.5 rounded-full border transition-all cursor-pointer",
                              enableAnimations ? "bg-accent/25 border-accent/50 text-accent" : "bg-white/10 border-white/10 text-white/40 hover:bg-white/20"
                            )}
                          >
                            <Sparkles size={14} />
                          </button>

                          {/* Back to Bookshelf (auto-saves active comic first!) */}
                          <button 
                            onClick={async () => {
                              if (isAutoplay) setIsAutoplay(false);
                              stopSpeaking();
                              await saveCurrentStoryToLibrary(true);
                              setStep('landing');
                              setTimeout(() => {
                                document.getElementById('bookshelf-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                              }, 120);
                            }}
                            className="flex items-center gap-1.5 text-xs font-black uppercase px-3 py-1.5 bg-white/15 text-white rounded-full hover:bg-white/25 border border-white/15 transition-all cursor-pointer"
                            title={language === 'he' ? "חזרה לספרייה (נשמר אוטומטית)" : "Back to Bookshelf (Auto-saved)"}
                          >
                            <span>📚</span>
                            <span>{language === 'he' ? "ספרייה" : language === 'fr' ? "Biblio" : "Library"}</span>
                          </button>

                          {/* New Story */}
                          <button 
                            onClick={() => {
                              if (isAutoplay) setIsAutoplay(false);
                              setStep('story');
                            }}
                            className="flex items-center gap-1.5 text-xs font-black uppercase px-3 py-1.5 bg-white/10 text-white rounded-full hover:bg-white/25 border border-white/15 transition-all cursor-pointer"
                            title={t.newStory}
                          >
                            <RotateCcw size={13} />
                            <span>{language === 'he' ? "סיפור חדש" : language === 'fr' ? "Nouveau" : "New Story"}</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                </div>

                {/* Collapsible Export, Download & Print Setup Drawer (Exposed Only When Needed) */}
                <AnimatePresence>
                  {showExportPanel && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: 'auto' }}
                      exit={{ opacity: 0, y: -8, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div
                        className={cn(
                          "bg-white border-4 border-black rounded-3xl p-4 sm:p-5 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] space-y-4",
                          isRTL && "text-right"
                        )}
                        dir={isRTL ? "rtl" : "ltr"}
                      >
                        {/* Row 1: Action Buttons (PDF, Print, Single Image, All ZIP) */}
                        <div className="flex flex-wrap items-center gap-2.5">
                          <button 
                            onClick={() => exportToPdf(comic, { pageSize: printSize, orientation: printOrientation, layout: printLayout, lang: language })}
                            className="flex items-center gap-2 text-xs font-black uppercase text-black bg-accent px-4 py-2.5 rounded-full hover:brightness-105 active:scale-95 transition-all border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] cursor-pointer"
                          >
                            <Download size={14} /> 
                            <span>{language === 'he' ? "שמור כ-PDF" : language === 'fr' ? "Enregistrer PDF" : "Save PDF"}</span>
                          </button>

                          <button 
                            onClick={() => window.print()}
                            className="flex items-center gap-2 text-xs font-black uppercase text-white bg-black px-4 py-2.5 rounded-full hover:bg-neutral-800 active:scale-95 transition-all border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,0.25)] cursor-pointer"
                          >
                            <Printer size={14} /> 
                            <span>{t.print}</span>
                          </button>

                          <button 
                            onClick={() => exportElementAsPng(comic.panels[activePanel], comic.title, activePanel + 1, comic.panels.length, language)}
                            className="flex items-center gap-2 text-xs font-black uppercase px-3.5 py-2.5 bg-neutral-100 text-black rounded-full hover:bg-neutral-200 border-2 border-black transition-all cursor-pointer"
                          >
                            <ImageIcon size={14} /> 
                            <span>{t.downloadPng}</span>
                          </button>

                          <button 
                            onClick={() => downloadAllPanelsAsZip(comic.panels, comic.title, language)}
                            className="flex items-center gap-2 text-xs font-black uppercase px-3.5 py-2.5 bg-neutral-100 text-black rounded-full hover:bg-neutral-200 border-2 border-black transition-all cursor-pointer"
                          >
                            <Download size={14} /> 
                            <span>{t.downloadAll}</span>
                          </button>
                        </div>

                        {/* Row 2: Compact Inline Page / Print Settings */}
                        <div className="pt-3 border-t-2 border-black/10 flex flex-wrap items-center gap-4 text-xs">
                          {/* Page Size */}
                          <div className="flex items-center gap-1.5">
                            <span className="font-black uppercase text-black/60">
                              {language === 'he' ? "גודל דף:" : "Paper:"}
                            </span>
                            <div className="inline-flex rounded-xl border-2 border-black overflow-hidden bg-neutral-100">
                              {(['A4', 'A5', 'A6'] as const).map((size) => (
                                <button
                                  key={size}
                                  onClick={() => setPrintSize(size)}
                                  className={cn(
                                    "px-2.5 py-1 font-black text-xs transition-colors cursor-pointer",
                                    printSize === size ? "bg-black text-white" : "text-black hover:bg-black/10"
                                  )}
                                >
                                  {size}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Orientation */}
                          <div className="flex items-center gap-1.5">
                            <span className="font-black uppercase text-black/60">
                              {language === 'he' ? "כיוון:" : "Orientation:"}
                            </span>
                            <div className="inline-flex rounded-xl border-2 border-black overflow-hidden bg-neutral-100">
                              {(['portrait', 'landscape'] as const).map((orient) => (
                                <button
                                  key={orient}
                                  onClick={() => setPrintOrientation(orient)}
                                  className={cn(
                                    "px-2.5 py-1 font-black text-xs transition-colors cursor-pointer",
                                    printOrientation === orient ? "bg-black text-white" : "text-black hover:bg-black/10"
                                  )}
                                >
                                  {orient === 'portrait'
                                    ? (language === 'he' ? "לאורך" : "Portrait")
                                    : (language === 'he' ? "לרוחב" : "Landscape")}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Panel Layout */}
                          <div className="flex items-center gap-1.5">
                            <span className="font-black uppercase text-black/60">
                              {language === 'he' ? "פריסה:" : "Layout:"}
                            </span>
                            <div className="inline-flex rounded-xl border-2 border-black overflow-hidden bg-neutral-100">
                              {(['one-per-page', 'grid'] as const).map((lay) => (
                                <button
                                  key={lay}
                                  onClick={() => setPrintLayout(lay)}
                                  className={cn(
                                    "px-2.5 py-1 font-black text-xs transition-colors cursor-pointer",
                                    printLayout === lay ? "bg-black text-white" : "text-black hover:bg-black/10"
                                  )}
                                >
                                  {lay === 'one-per-page'
                                    ? (language === 'he' ? "1 בעמוד" : "1 / Page")
                                    : (language === 'he' ? "רשת (Grid)" : "Grid")}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Side-by-Side Open Storybook Spread (Hero Comic Image Dominant!) */}
              <div className="relative group no-print w-full max-w-6xl mx-auto flex items-center justify-center gap-1.5 sm:gap-2.5">
                {/* Flank Left Navigation Arrow Button */}
                <button
                  type="button"
                  disabled={isRTL ? activePanel === comic.panels.length - 1 : activePanel === 0}
                  onClick={() => {
                    if (isAutoplay) setIsAutoplay(false);
                    if (isRTL) {
                      setActivePanel(p => Math.min(comic.panels.length - 1, p + 1));
                    } else {
                      setActivePanel(p => Math.max(0, p - 1));
                    }
                  }}
                  className="flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full border-2 border-black bg-white/95 text-black hover:bg-black hover:text-accent shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:scale-90 transition-all cursor-pointer shrink-0 disabled:opacity-20 disabled:pointer-events-none z-10 touch-manipulation select-none"
                  title={isRTL ? (language === 'he' ? 'עמוד הבא (חץ שמאלה)' : 'Next Page (Left Arrow)') : (language === 'he' ? 'עמוד קודם (חץ שמאלה)' : 'Previous Page (Left Arrow)')}
                >
                  <ArrowLeft size={20} />
                </button>

                <div className="flex-1 min-w-0">
                  <AnimatePresence mode="wait">
                    <motion.div 
                      key={activePanel}
                      ref={comicCardRef}
                      onTouchStart={handleReaderTouchStart}
                      onTouchEnd={handleReaderTouchEnd}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.02 }}
                      className="bg-white border-3 sm:border-4 border-black rounded-2xl sm:rounded-3xl overflow-hidden shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] relative grid grid-cols-1 md:grid-cols-12 min-h-[400px] md:h-[65vh] md:min-h-[500px] md:max-h-[700px] select-none touch-pan-y"
                    >
                    {/* Illustration Page (Hero Artwork: 7 cols on desktop — 60%+ of the spread!) */}
                    <div
                      className="md:col-span-7 h-[38vh] sm:h-[46vh] md:h-full bg-neutral-900/5 border-b-2 md:border-b-0 md:border-r-2 border-black/15 relative overflow-hidden flex items-center justify-center p-2 sm:p-3"
                      style={{ perspective: '1200px' }}
                    >
                      {comic.panels[activePanel] && comic.panels[activePanel].imageUrl ? (
                        <div
                          onClick={() => comic.panels[activePanel]?.imageUrl && setZoomedBoardUrl(comic.panels[activePanel].imageUrl)}
                          className="w-full h-full relative flex items-center justify-center cursor-zoom-in"
                          style={{ transformStyle: 'preserve-3d' }}
                          title={language === 'he' ? 'לחץ להגדלת הציור' : 'Click to zoom drawing'}
                        >
                          <motion.img 
                            src={comic.panels[activePanel].imageUrl} 
                            alt={`Panel ${activePanel + 1}`}
                            className="w-full h-full object-contain rounded-xl origin-center max-h-full drop-shadow-md"
                            referrerPolicy="no-referrer"
                            animate={enableAnimations ? { 
                              scale: [1.0, 1.02, 1.01, 1.02, 1.0],
                              rotateX: [0, 0.8, -0.8, 0.5, 0],
                              rotateY: [0, -1.0, 1.0, -0.5, 0],
                              y: [0, -1.5, 1.5, -1, 0],
                            } : {
                              scale: 1,
                              rotateX: 0,
                              rotateY: 0,
                              y: 0,
                            }}
                            transition={enableAnimations ? {
                              duration: 10,
                              repeat: Infinity,
                              ease: "easeInOut"
                            } : { duration: 0 }}
                          />
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full gap-2.5 text-center p-3">
                          {isGenerating || retryingPanelIndex === activePanel ? (
                            <div className="flex flex-col items-center gap-2">
                              <Loader2 className="animate-spin text-accent" size={32} />
                              <p className="text-xs font-bold opacity-60">{t.steps.generating}</p>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2 max-w-xs">
                              <AlertCircle size={30} className="text-red-500 opacity-70" />
                              <div className="space-y-0.5">
                                <p className="font-black text-black text-xs uppercase">
                                  {language === 'he' ? `ציור פאנל ${activePanel + 1} נכשל` : `Panel ${activePanel + 1} Image Failed`}
                                </p>
                                <p className="text-[10px] text-black/60 font-medium line-clamp-2">
                                  {panelError || (language === 'he' ? 'מנוע התמונות החזיר שגיאה. נסה שוב או החלף מנוע.' : 'Image engine returned an error. Retry or switch engine.')}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center justify-center gap-1.5">
                                <button 
                                  onClick={() => retryPanel(activePanel)}
                                  className="flex items-center gap-1 px-3.5 py-1.5 bg-black text-accent rounded-full font-black text-[10px] uppercase hover:scale-105 active:scale-95 transition-transform cursor-pointer border-2 border-black"
                                >
                                  <Sparkles size={11} /> {t.retry}
                                </button>
                                <button 
                                  onClick={() => setShowDiagnostics(true)}
                                  className="flex items-center gap-1 px-3 py-1.5 bg-white text-black rounded-full font-black text-[10px] uppercase hover:bg-neutral-100 transition-colors cursor-pointer border-2 border-black"
                                >
                                  <span>⚙️</span>
                                  <span>{language === 'he' ? 'החלף מנוע' : 'Switch Engine'}</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                      
                      {/* Mood Indicator */}
                      {comic.panels[activePanel] && (
                        <div className="absolute top-2 right-2 bg-black text-white px-2 py-0.5 rounded-full text-[9px] font-black uppercase italic tracking-widest shadow-xs">
                          {comic.panels[activePanel].mood}
                        </div>
                      )}
                    </div>

                    {/* Story & Dialogue Page (Clean Storytelling Only: 5 cols on desktop) */}
                    <div 
                      className="md:col-span-5 h-full flex flex-col justify-between p-3.5 sm:p-5 gap-3 overflow-hidden bg-[#FFFDF7]"
                      dir={isRTL ? "rtl" : "ltr"}
                    >
                      {comic.panels[activePanel] && comic.panels[activePanel].dialogue && (
                        <div className="flex justify-center shrink-0">
                          <motion.div 
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className={cn(
                              "bg-white border-2 border-black px-3.5 py-1.5 sm:py-2 rounded-xl font-black text-xs sm:text-sm relative shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] w-full leading-snug",
                              isRTL ? "text-right" : "text-center"
                            )}
                            dir={isRTL ? "rtl" : "ltr"}
                          >
                            <Sparkles size={13} className="inline-block mx-1.5 text-accent" />
                            <span>"{comic.panels[activePanel].dialogue}"</span>
                          </motion.div>
                        </div>
                      )}

                      {comic.panels[activePanel] && (
                        <div 
                          onClick={() => {
                            if (isAutoplay) setIsAutoplay(false);
                            const fullText = [comic.panels[activePanel].caption, comic.panels[activePanel].dialogue].filter(Boolean).join('. ');
                            speak(fullText, language, comic.panels[activePanel].mood, comic.voicePersona || voicePersona || 'storyteller', undefined, comic.voiceGender || voiceGender || 'male');
                          }}
                          className="flex-1 min-h-0 bg-amber-50/75 border-2 border-black/15 p-3.5 sm:p-4 rounded-2xl cursor-pointer hover:bg-accent/10 transition-colors group/caption relative flex flex-col justify-between overflow-hidden shadow-xs"
                          dir={isRTL ? "rtl" : "ltr"}
                        >
                          <div className={cn("overflow-y-auto flex-1", isRTL ? "pl-1" : "pr-1")}>
                            <p 
                              dir={isRTL ? "rtl" : "ltr"}
                              className={cn(
                                "text-sm sm:text-base md:text-lg font-medium leading-relaxed opacity-95 whitespace-pre-line text-black",
                                isRTL && "text-right"
                              )}
                            >
                              {comic.panels[activePanel].caption}
                            </p>
                          </div>
                          <div className="mt-2.5 pt-2 border-t border-black/10 flex items-center justify-between text-[11px] font-black uppercase tracking-wider opacity-60 group-hover/caption:opacity-100 transition-opacity shrink-0">
                            <span className="flex items-center gap-1.5 text-accent">
                              <Volume2 size={13} /> {t.clickToHear}
                            </span>
                            {isAutoplay && (
                              <span className="text-emerald-600 font-extrabold flex items-center gap-1.5 animate-pulse">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                                {language === 'he' ? "בניגון אוטומטי..." : language === 'fr' ? "Lecture auto..." : "Autoplay ON..."}
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                </AnimatePresence>
                </div>

                {/* Flank Right Navigation Arrow Button */}
                <button
                  type="button"
                  disabled={isRTL ? activePanel === 0 : activePanel === comic.panels.length - 1}
                  onClick={() => {
                    if (isAutoplay) setIsAutoplay(false);
                    if (isRTL) {
                      setActivePanel(p => Math.max(0, p - 1));
                    } else {
                      setActivePanel(p => Math.min(comic.panels.length - 1, p + 1));
                    }
                  }}
                  className="flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full border-2 border-black bg-white/95 text-black hover:bg-black hover:text-accent shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:scale-90 transition-all cursor-pointer shrink-0 disabled:opacity-20 disabled:pointer-events-none z-10 touch-manipulation select-none"
                  title={isRTL ? (language === 'he' ? 'עמוד קודם (חץ ימינה)' : 'Previous Page (Right Arrow)') : (language === 'he' ? 'עמוד הבא (חץ ימינה)' : 'Next Page (Right Arrow)')}
                >
                  <ArrowRight size={20} />
                </button>
              </div>

              {/* Single Compact Row: Prev/Next + Page Thumbnails */}
              <div className="flex flex-col gap-2 no-print w-full max-w-6xl mx-auto">
                <div className="flex items-center justify-between gap-2 bg-white/80 border-2 border-black rounded-2xl px-3 py-1.5 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] select-none">
                  {/* Prev Button with explicit label & keyboard hint */}
                  <button 
                    disabled={activePanel === 0}
                    onClick={() => {
                      if (isAutoplay) setIsAutoplay(false);
                      setActivePanel(p => Math.max(0, p - 1));
                    }} 
                    className="px-3 sm:px-4 py-2 sm:py-2.5 bg-black text-accent rounded-xl disabled:opacity-25 cursor-pointer shrink-0 active:scale-95 flex items-center gap-1.5 text-xs sm:text-sm font-black uppercase transition-all shadow-xs border border-black touch-manipulation"
                    title={language === 'he' ? 'עמוד קודם (חץ במקלדת)' : 'Previous Page (Arrow Key)'}
                  >
                    {isRTL ? <ArrowRight size={14} /> : <ArrowLeft size={14} />}
                    <span>{language === 'he' ? 'קודם' : 'Prev'}</span>
                  </button>

                  {/* Thumbnails Strip */}
                  <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-1 px-1 flex-1 justify-start md:justify-center scrollbar-hide touch-pan-x">
                    {comic.panels.map((p, i) => (
                      <button 
                        key={i}
                        onClick={() => {
                          if (isAutoplay) setIsAutoplay(false);
                          setActivePanel(i);
                        }}
                        className={cn(
                          "flex-shrink-0 w-11 h-11 sm:w-12 sm:h-12 md:w-13 md:h-13 rounded-xl border-2 overflow-hidden transition-all bg-white cursor-pointer active:scale-95 touch-manipulation select-none",
                          activePanel === i ? "border-black scale-105 ring-2 ring-accent" : "border-black/20 grayscale opacity-55 hover:opacity-100"
                        )}
                      >
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gray-100 text-[9px] font-black text-black/60">
                            #{i + 1}
                          </div>
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Next Button with explicit label & keyboard hint */}
                  <button 
                    disabled={activePanel === comic.panels.length - 1}
                    onClick={() => {
                      if (isAutoplay) setIsAutoplay(false);
                      setActivePanel(p => Math.min(comic.panels.length - 1, p + 1));
                    }} 
                    className="px-3 sm:px-4 py-2 sm:py-2.5 bg-black text-accent rounded-xl disabled:opacity-25 cursor-pointer shrink-0 active:scale-95 flex items-center gap-1.5 text-xs sm:text-sm font-black uppercase transition-all shadow-xs border border-black touch-manipulation"
                    title={language === 'he' ? 'עמוד הבא (חץ במקלדת)' : 'Next Page (Arrow Key)'}
                  >
                    <span>{language === 'he' ? 'הבא' : 'Next'}</span>
                    {isRTL ? <ArrowLeft size={14} /> : <ArrowRight size={14} />}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        </MotionConfig>
      </main>

      <footer className="relative z-10 py-2 px-4 text-center mt-auto no-print max-w-2xl mx-auto">
        <div className="text-[10px] font-bold uppercase opacity-75 flex items-center justify-center gap-2 flex-wrap text-black">
          <span>Comicskido &copy; 2026</span>
          <span>•</span>
          <span>Personalized Story Book Studio</span>
        </div>
        <div className="mt-1 text-[10px] font-black uppercase flex items-center justify-center gap-x-2 gap-y-1 flex-wrap text-black/70">
          <a href="/legal/legal.html" target="_blank" rel="noopener noreferrer" className="text-blue-800 underline hover:text-blue-950">
            {language === 'he' ? 'מרכז משפטי' : language === 'fr' ? 'Hub juridique' : language === 'es' ? 'Centro legal' : language === 'de' ? 'Rechtliches' : 'Legal Hub'}
          </a>
          <span aria-hidden="true">•</span>
          <a href="/legal/terms.html" target="_blank" rel="noopener noreferrer" className="text-blue-800 underline hover:text-blue-950">
            {language === 'he' ? 'תנאי שימוש' : language === 'fr' ? "Conditions d'utilisation" : language === 'es' ? 'Términos de uso' : language === 'de' ? 'Nutzungsbedingungen' : 'Terms of Use'}
          </a>
          <span aria-hidden="true">•</span>
          <a href="/legal/privacy.html" target="_blank" rel="noopener noreferrer" className="text-blue-800 underline hover:text-blue-950">
            {language === 'he' ? 'פרטיות ונתונים' : language === 'fr' ? 'Confidentialité & données' : language === 'es' ? 'Privacidad y datos' : language === 'de' ? 'Datenschutz' : 'Privacy & Data'}
          </a>
          <span aria-hidden="true">•</span>
          <a href="/legal/licenses.html" target="_blank" rel="noopener noreferrer" className="text-blue-800 underline hover:text-blue-950">
            {language === 'he' ? 'רישיונות' : language === 'fr' ? 'Licences' : language === 'es' ? 'Licencias' : language === 'de' ? 'Lizenzen' : 'Licenses'}
          </a>
        </div>
      </footer>

      {/* Clean AI Engine & Studio Settings Modal */}
      <AnimatePresence>
        {showDiagnostics && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 no-print" onClick={() => setShowDiagnostics(false)}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#FAF9F6] border-4 border-black p-6 rounded-[2rem] shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] max-w-xl w-full text-black relative space-y-5 overflow-hidden max-h-[90vh] overflow-y-auto"
              dir={isRTL ? "rtl" : "ltr"}
            >
              {/* Heading */}
              <div className="border-b-3 border-black pb-3 flex justify-between items-center">
                <div className={cn("flex-1", isRTL ? "text-right" : "text-left")}>
                  <h2 className="text-xl sm:text-2xl font-black uppercase italic tracking-tight text-black">
                    {language === 'he' ? "הגדרות מנוע AI ומודלים" : language === 'fr' ? "Paramètres Moteur IA" : "AI Engine & Model Settings"}
                  </h2>
                  <p className="text-xs font-bold text-black/60 mt-0.5">
                    {language === 'he' ? "בחירת מנוע ציור קומיקס ומנוע כתיבת עלילה" : "Choose your preferred Image & Story AI engines"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDiagnostics(false)}
                  className="w-8 h-8 rounded-full bg-black text-white font-black text-sm flex items-center justify-center hover:bg-neutral-800 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* 1. Image AI Engine Selection */}
              <div className="bg-white border-2 border-black p-4 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-black flex items-center gap-1.5">
                    <ImageIcon size={14} className="text-purple-600" />
                    <span>{language === 'he' ? "1. מנוע ציור תמונות (Image AI)" : "1. Comic Image AI Engine"}</span>
                  </h4>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-400">
                    {language === 'he' ? "🟢 מחובר ותקין" : "🟢 Connected & Working"}
                  </span>
                </div>

                {/* Engine Provider Cards with Explicit Working Status */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => handleSetImageEngine('gemini')}
                    className={cn(
                      "p-3 rounded-xl border-2 border-black flex flex-col gap-1 transition-all cursor-pointer",
                      isRTL ? "text-right" : "text-left",
                      imageEngine === 'gemini' 
                        ? "bg-purple-900 text-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]" 
                        : "bg-gray-100 text-black/80 hover:bg-gray-200"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-extrabold uppercase text-[10px]">Google Gemini</span>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500 text-black">
                        {language === 'he' ? "🟢 מומלץ" : "🟢 Best"}
                      </span>
                    </div>
                    <span className="text-[10px] opacity-85 leading-tight">
                      {language === 'he' ? "5 מודלים פעילים ומהירים" : "5 Active Fast Models"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSetImageEngine('huggingface')}
                    className={cn(
                      "p-3 rounded-xl border-2 border-black flex flex-col gap-1 transition-all cursor-pointer",
                      isRTL ? "text-right" : "text-left",
                      imageEngine === 'huggingface' 
                        ? "bg-amber-400 text-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]" 
                        : "bg-gray-100 text-black/80 hover:bg-gray-200"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-extrabold uppercase text-[10px]">Hugging Face</span>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500 text-black">
                        {language === 'he' ? "🟢 תקין" : "🟢 Working"}
                      </span>
                    </div>
                    <span className="text-[10px] opacity-85 leading-tight">
                      {language === 'he' ? "FLUX.1 Schnell (חינמי)" : "FLUX.1 Schnell (Free)"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSetImageEngine('pollinations')}
                    className={cn(
                      "p-3 rounded-xl border-2 border-black flex flex-col gap-1 transition-all cursor-pointer",
                      isRTL ? "text-right" : "text-left",
                      imageEngine === 'pollinations' 
                        ? "bg-blue-600 text-white shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]" 
                        : "bg-gray-100 text-black/80 hover:bg-gray-200"
                    )}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-extrabold uppercase text-[10px]">Pollinations</span>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-300 text-black">
                        {language === 'he' ? "🟡 איטי" : "🟡 Slow"}
                      </span>
                    </div>
                    <span className="text-[10px] opacity-85 leading-tight">
                      {language === 'he' ? "חינמי (תמונה כל 15 שנ׳)" : "Free (1 img / 15s limit)"}
                    </span>
                  </button>
                </div>

                {/* Clear Visual List of Working Image Models (Replaces Confusing Dropdown) */}
                <div className="pt-1 space-y-1.5">
                  <label className="block text-[10px] font-black uppercase text-black/60">
                    {language === 'he' ? "בחר תת-מודל ציור (כולם בדוקים ופעילים):" : "Select Active Image Model (All Verified Working):"}
                  </label>

                  {imageEngine === 'gemini' ? (
                    <div className="grid grid-cols-1 gap-1.5">
                      {([
                        {
                          id: 'gemini-3.1-flash-image',
                          title: 'Gemini 3.1 Flash Image (Nano Banana 2)',
                          desc: language === 'he' ? 'מומלץ — מהיר מאוד ושומר על דמיון לדמויות' : 'Recommended — Fast & strong character likeness',
                          price: language === 'he' ? '$0.039 / תמונה' : '$0.039 / img',
                          badge: language === 'he' ? '🟢 עובד (מומלץ)' : '🟢 Working (Best)',
                        },
                        {
                          id: 'gemini-nano-banana-2.1',
                          title: 'Gemini Nano Banana 2.1',
                          desc: language === 'he' ? 'החדש ביותר — צבעים עשירים וקו קומיקס חד' : 'Latest — Vivid colors & crisp comic linework',
                          price: language === 'he' ? '$0.039 / תמונה' : '$0.039 / img',
                          badge: language === 'he' ? '🟢 עובד' : '🟢 Working',
                        },
                        {
                          id: 'gemini-3-pro-image',
                          title: 'Gemini 3 Pro Image (Nano Banana Pro)',
                          desc: language === 'he' ? 'איכות Pro גבוהה במיוחד (מעט איטי יותר)' : 'Pro high-detail resolution (slightly slower)',
                          price: language === 'he' ? '$0.080 / תמונה' : '$0.080 / img',
                          badge: language === 'he' ? '🟢 עובד' : '🟢 Working',
                        },
                        {
                          id: 'gemini-3.1-flash-lite-image',
                          title: 'Gemini 3.1 Flash Lite Image',
                          desc: language === 'he' ? 'קל, חסכוני ומהיר במיוחד ליצירה מיידית' : 'Ultra-lightweight, cheapest & fastest generation',
                          price: language === 'he' ? '$0.020 / תמונה' : '$0.020 / img',
                          badge: language === 'he' ? '🟢 עובד' : '🟢 Working',
                        },
                        {
                          id: 'gemini-2.5-flash-image',
                          title: 'Gemini 2.5 Flash Image',
                          desc: language === 'he' ? 'מודל יציב וקלאסי לאיור פאנלים' : 'Classic stable comic panel illustrator',
                          price: language === 'he' ? '$0.039 / תמונה' : '$0.039 / img',
                          badge: language === 'he' ? '🟢 עובד' : '🟢 Working',
                        },
                      ] as const).map((m) => {
                        const active = geminiSubModel === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleSetGeminiSubModel(m.id)}
                            className={cn(
                              "w-full px-3 py-2 rounded-xl border-2 flex items-center justify-between gap-2 transition-all cursor-pointer",
                              isRTL ? "text-right" : "text-left",
                              active
                                ? "bg-purple-950 text-white border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                                : "bg-neutral-50 text-black border-black/20 hover:border-black hover:bg-neutral-100"
                            )}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="font-mono font-black text-xs leading-snug break-words">
                                {active ? "✓ " : ""}{m.title}
                              </div>
                              <div className={cn("text-[10px] leading-snug break-words", active ? "text-purple-200" : "text-black/60")}>
                                {m.desc}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className={cn(
                                "font-mono text-[10px] font-black px-2 py-0.5 rounded-full border",
                                active
                                  ? "bg-[#FFB800] text-black border-black"
                                  : "bg-amber-100 text-amber-950 border-amber-300"
                              )}>
                                {m.price}
                              </span>
                              <span className={cn(
                                "text-[10px] font-black px-2 py-0.5 rounded-full border",
                                active
                                  ? "bg-emerald-400 text-black border-black"
                                  : "bg-emerald-50 text-emerald-800 border-emerald-300"
                              )}>
                                {m.badge}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : imageEngine === 'huggingface' ? (
                    <div className="space-y-1.5">
                      <button
                        type="button"
                        onClick={() => handleSetHfSubModel('black-forest-labs/FLUX.1-schnell')}
                        className={cn(
                          "w-full px-3 py-2.5 rounded-xl border-2 border-black bg-black text-amber-300 flex items-center justify-between gap-2 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] cursor-pointer",
                          isRTL ? "text-right" : "text-left"
                        )}
                      >
                        <div>
                          <div className="font-mono font-black text-xs">✓ FLUX.1 Schnell (Black Forest Labs)</div>
                          <div className="text-[10px] text-amber-100/80">
                            {language === 'he' ? 'המודל היחיד ב-HF שעובד חינם ללא קרדיט (ZeroGPU)' : 'Only HF model working for free via ZeroGPU Space'}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono text-[10px] font-black px-2 py-0.5 rounded-full bg-[#FFB800] text-black border border-black">
                            {language === 'he' ? '$0.00 (חינם)' : '$0.00 Free'}
                          </span>
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-400 text-black border border-black">
                            {language === 'he' ? '🟢 עובד' : '🟢 Working'}
                          </span>
                        </div>
                      </button>
                      <p className="text-[10px] text-black/60 font-bold px-1">
                        {language === 'he'
                          ? 'ℹ️ שאר מודלי HF (כגון SDXL ו-FLUX.1-dev) הוסרו מהרשימה כי חשבון ה-HF שלך ללא קרדיט בתשלום (שגיאה 402).'
                          : 'ℹ️ Other HF models (SDXL, FLUX.1-dev) were hidden because your HF account has 0 paid router credits (HTTP 402).'}
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      {([
                        { id: 'flux', title: 'Pollinations FLUX', price: language === 'he' ? '$0.00 חינם' : '$0.00 Free', badge: language === 'he' ? '🟡 עובד (איטי)' : '🟡 Working (Slow)' },
                        { id: 'sana', title: 'Pollinations Sana', price: language === 'he' ? '$0.00 חינם' : '$0.00 Free', badge: language === 'he' ? '🟡 עובד (איטי)' : '🟡 Working (Slow)' },
                        { id: 'turbo', title: 'Pollinations Turbo', price: language === 'he' ? '$0.00 חינם' : '$0.00 Free', badge: language === 'he' ? '🟡 עובד (איטי)' : '🟡 Working (Slow)' },
                      ] as const).map((m) => {
                        const active = pollinationsSubModel === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleSetPollinationsSubModel(m.id)}
                            className={cn(
                              "p-2.5 rounded-xl border-2 flex flex-col justify-between gap-1 transition-all cursor-pointer",
                              isRTL ? "text-right" : "text-left",
                              active
                                ? "bg-blue-950 text-white border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                                : "bg-neutral-50 text-black border-black/20 hover:border-black"
                            )}
                          >
                            <span className="font-mono font-black text-xs">{active ? "✓ " : ""}{m.title}</span>
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded bg-amber-200 text-black">{m.price}</span>
                              <span className="text-[9px] font-black text-amber-500">{m.badge}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* 2. Story Decomposition AI Engine Selection (Only Working Gemini Models) */}
              <div className="bg-white border-2 border-black p-4 rounded-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-black flex items-center gap-1.5">
                    <BookOpen size={14} className="text-amber-600" />
                    <span>{language === 'he' ? "2. מנוע כתיבת ופירוק עלילה (Story AI)" : "2. Story Writing & Decomposition AI"}</span>
                  </h4>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-400">
                    {language === 'he' ? "🟢 Google Gemini פעיל" : "🟢 Google Gemini Active"}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-1.5">
                  {([
                    {
                      id: 'gemini-3.6-flash',
                      title: 'Gemini 3.6 Flash',
                      desc: language === 'he' ? 'מומלץ — יציב ומדויק לעלילה' : 'Recommended — Balanced & accurate',
                      price: language === 'he' ? '~$0.0003 / סיפור ($0.10/1M)' : '~$0.0003 / story ($0.10/1M)',
                    },
                    {
                      id: 'gemini-3.8-flash',
                      title: 'Gemini 3.8 Flash',
                      desc: language === 'he' ? 'החדש ביותר של גוגל' : 'Newest Flash model',
                      price: language === 'he' ? '~$0.0003 / סיפור ($0.10/1M)' : '~$0.0003 / story ($0.10/1M)',
                    },
                    {
                      id: 'gemini-3.7-flash',
                      title: 'Gemini 3.7 Flash',
                      desc: language === 'he' ? 'מעולה לעברית ושפות' : 'Great multilingual writing',
                      price: language === 'he' ? '~$0.0003 / סיפור ($0.10/1M)' : '~$0.0003 / story ($0.10/1M)',
                    },
                    {
                      id: 'gemini-3.5-flash',
                      title: 'Gemini 3.5 Flash',
                      desc: language === 'he' ? 'מהיר לתרגום ותסריט' : 'Fast script & translation',
                      price: language === 'he' ? '~$0.0002 / סיפור ($0.075/1M)' : '~$0.0002 / story ($0.075/1M)',
                    },
                    {
                      id: 'gemini-3.1-flash-lite',
                      title: 'Gemini 3.1 Flash Lite',
                      desc: language === 'he' ? 'הכי מהיר וחסכוני בטוקנים' : 'Fastest & lowest token cost',
                      price: language === 'he' ? '~$0.0001 / סיפור ($0.04/1M)' : '~$0.0001 / story ($0.04/1M)',
                    },
                    {
                      id: 'gemini-3.1-pro-preview',
                      title: 'Gemini 3.1 Pro',
                      desc: language === 'he' ? 'עלילה מורכבת ועמוקה (יקר יותר)' : 'Deep complex storytelling (Pro tier)',
                      price: language === 'he' ? '~$0.0025 / סיפור ($1.25/1M)' : '~$0.0025 / story ($1.25/1M)',
                    },
                  ] as const).map((m) => {
                    const active = storyEngine === 'gemini' && geminiStorySubModel === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          if (storyEngine !== 'gemini') handleSetStoryEngine('gemini');
                          handleSetGeminiStorySubModel(m.id);
                        }}
                        className={cn(
                          "w-full px-3 py-2 rounded-xl border-2 flex items-center justify-between gap-2 transition-all cursor-pointer",
                          isRTL ? "text-right" : "text-left",
                          active
                            ? "bg-purple-950 text-white border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                            : "bg-neutral-50 text-black border-black/20 hover:border-black hover:bg-neutral-100"
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-mono font-black text-xs leading-snug break-words">
                            {active ? "✓ " : ""}{m.title}
                          </div>
                          <div className={cn("text-[10px] leading-snug break-words", active ? "text-purple-200" : "text-black/60")}>
                            {m.desc}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={cn(
                            "font-mono text-[10px] font-black px-2 py-0.5 rounded-full border",
                            active
                              ? "bg-[#FFB800] text-black border-black"
                              : "bg-amber-100 text-amber-950 border-amber-300"
                          )}>
                            {m.price}
                          </span>
                          <span className={cn(
                            "text-[10px] font-black px-2 py-0.5 rounded-full border",
                            active
                              ? "bg-emerald-400 text-black border-black"
                              : "bg-emerald-50 text-emerald-800 border-emerald-300"
                          )}>
                            {language === 'he' ? '🟢 עובד' : '🟢 OK'}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Auto-Fallback Toggle & Animations */}
              <div className="bg-amber-50 border-2 border-black p-4 rounded-2xl space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-black uppercase text-black">
                      {language === 'he' ? "גיבוי תת-מודלים אוטומטי (Auto-Fallback)" : "Sub-Model Auto-Fallback"}
                    </h4>
                    <p className="text-[11px] text-black/70 leading-snug mt-0.5">
                      {language === 'he'
                        ? "כאשר פעיל: מנסה תת-מודל נוסף מאותו ספק אם המודל הראשי עמוס (ללא מעבר שקט ל-Pollinations)."
                        : "When enabled: tries backup sub-models within the same provider if the primary model is busy (never switches silently to Pollinations)."}
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input 
                      type="checkbox" 
                      checked={autoFallback} 
                      onChange={(e) => handleSetAutoFallback(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-12 h-6 bg-zinc-300 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-black after:border-2 after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500 border-2 border-black"></div>
                  </label>
                </div>
              </div>

              {/* 4. Token Usage & Production Cost Ledger */}
              <div className="bg-white border-2 border-black p-4 rounded-2xl space-y-3">
                <div className="flex justify-between items-center text-xs font-black uppercase tracking-wide">
                  <span>{language === 'he' ? "4. ניצול טוקנים ועלויות ייצור (Tokens & Cost)" : "4. Token Usage & Cost Ledger"}</span>
                  <span className="font-mono text-[11px]">
                    {totalTokens.toLocaleString()} / {SESSION_CREDIT.toLocaleString()} tkn
                  </span>
                </div>

                {/* Token Progress bar */}
                <div className="w-full h-3.5 bg-gray-100 border-2 border-black rounded-full overflow-hidden p-0.5">
                  <div 
                    className="h-full bg-accent rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, (totalTokens / SESSION_CREDIT) * 100)}%` }}
                  />
                </div>

                {/* API Status & Latency */}
                <div className="grid grid-cols-2 gap-2 text-xs font-bold">
                  <div className={cn("bg-[#EFECE6] p-2.5 rounded-xl border border-black/30", isRTL ? "text-right" : "text-left")}>
                    <span className="block text-[9px] uppercase opacity-60 font-black">
                      {language === 'he' ? "סטטוס אחרון" : "Last API Status"}
                    </span>
                    <span className="font-mono text-[10px] text-emerald-700 leading-tight block truncate" title={aiStats.lastApiStatus}>
                      {aiStats.lastApiStatus}
                    </span>
                  </div>
                  <div className={cn("bg-[#EFECE6] p-2.5 rounded-xl border border-black/30", isRTL ? "text-right" : "text-left")}>
                    <span className="block text-[9px] uppercase opacity-60 font-black">
                      {language === 'he' ? "זמן תגובה" : "Latency"}
                    </span>
                    <span className="font-mono text-[10px] text-black leading-tight block">
                      {aiStats.lastApiResponseTimeMs ? `${aiStats.lastApiResponseTimeMs.toLocaleString()}ms` : "0ms"}
                    </span>
                  </div>
                </div>

                {/* Detailed Cost Ledger */}
                <div className="bg-[#E9E6DC] border-2 border-black rounded-xl overflow-hidden divide-y divide-black/15 font-mono text-[11px] font-bold">
                  <div className="p-2 flex justify-between items-center bg-white/30">
                    <span className="opacity-80 text-[10px]">
                      {language === 'he' ? `קלט עלילה (${aiStats.textModelName})` : `Story Prompts (${aiStats.textModelName})`}
                    </span>
                    <span>{aiStats.textPromptTokens.toLocaleString()} tkn ≈ ${textPromptCost.toFixed(5)}</span>
                  </div>
                  <div className="p-2 flex justify-between items-center bg-white/30">
                    <span className="opacity-80 text-[10px]">
                      {language === 'he' ? `פלט עלילה (${aiStats.textModelName})` : `Story Output (${aiStats.textModelName})`}
                    </span>
                    <span>{aiStats.textCompletionTokens.toLocaleString()} tkn ≈ ${textCompletionCost.toFixed(5)}</span>
                  </div>
                  <div className="p-2 flex justify-between items-center bg-white/30">
                    <span className="opacity-80 text-[10px]">
                      {language === 'he' ? `פורטרטים (${aiStats.imageModelName})` : `Portraits (${aiStats.imageModelName})`}
                    </span>
                    <span>{aiStats.characterCalls} cards ≈ ${characterCost.toFixed(3)}</span>
                  </div>
                  <div className="p-2 flex justify-between items-center bg-white/30">
                    <span className="opacity-80 text-[10px]">
                      {language === 'he' ? `פאנלים (${aiStats.imageModelName})` : `Comic Panels (${aiStats.imageModelName})`}
                    </span>
                    <span>{aiStats.imageCalls} panels ≈ ${imageCost.toFixed(3)}</span>
                  </div>
                  <div className="p-2.5 flex justify-between items-center bg-black text-[#FFB800] uppercase font-black tracking-wide text-xs">
                    <span>{language === 'he' ? 'סה"כ עלות משוערת' : 'Total Estimated Cost'}</span>
                    <span>${totalCostUSD.toFixed(5)} USD</span>
                  </div>
                </div>
              </div>

              {/* Secondary Developer Tools Row */}
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowDiagnostics(false);
                    setShowTerminalLogs(true);
                  }}
                  className="flex-1 py-2.5 px-3 bg-neutral-900 text-amber-400 border-2 border-black rounded-xl font-black uppercase text-[11px] flex items-center justify-center gap-1.5 hover:bg-black cursor-pointer"
                >
                  <Terminal size={14} />
                  <span>{language === 'he' ? "לוגים חיים" : "Live Logs"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowDiagnostics(false);
                    setShowModelReportModal(true);
                  }}
                  className="flex-1 py-2.5 px-3 bg-white text-black border-2 border-black rounded-xl font-black uppercase text-[11px] flex items-center justify-center gap-1.5 hover:bg-neutral-100 cursor-pointer"
                >
                  <BarChart2 size={14} />
                  <span>{language === 'he' ? "דוח מודלים" : "Model Report"}</span>
                </button>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setShowDiagnostics(false)}
                className="w-full py-3 bg-black text-accent rounded-2xl border-2 border-black font-black uppercase text-xs hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                {language === 'he' ? "שמור וסגור" : language === 'fr' ? "Fermer" : "Done"}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Terminal Logs Modal Component (accessible via AI Settings) */}
      <TerminalLogsModal
        isOpen={showTerminalLogs}
        onClose={() => setShowTerminalLogs(false)}
        language={language}
      />

      {/* Model Usage & Cost Summary Report Modal (accessible via Top Header & AI Settings) */}
      <ModelReportModal
        isOpen={showModelReportModal}
        onClose={() => setShowModelReportModal(false)}
        language={language}
        costData={{
          totalTokens,
          sessionCredit: SESSION_CREDIT,
          textPromptTokens: aiStats.textPromptTokens,
          textCompletionTokens: aiStats.textCompletionTokens,
          textPromptCost,
          textCompletionCost,
          characterCalls: aiStats.characterCalls,
          characterCost,
          imageCalls: aiStats.imageCalls,
          imageCost,
          totalCostUSD,
          textModelName: aiStats.textModelName,
          imageModelName: aiStats.imageModelName,
          lastApiStatus: aiStats.lastApiStatus,
          lastApiResponseTimeMs: aiStats.lastApiResponseTimeMs,
        }}
      />

      <AboutModal
        isOpen={showAboutModal}
        onClose={() => setShowAboutModal(false)}
        currentLanguage={language}
        versionNumber={VERSION_NUMBER}
        buildNumber={BUILD_NUMBER}
      />

      {/* Full-Screen Lightbox Zoom Modal for Style Comparison Boards */}
      <AnimatePresence>
        {zoomedBoardUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomedBoardUrl(null)}
            className="fixed inset-0 z-[120] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out no-print"
          >
            <div className="relative max-w-5xl max-h-[92vh] flex flex-col items-center">
              <button
                type="button"
                onClick={() => setZoomedBoardUrl(null)}
                className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-accent text-black border-2 border-black font-black text-base flex items-center justify-center shadow-lg hover:scale-105 cursor-pointer z-10"
              >
                ✕
              </button>
              <img
                src={zoomedBoardUrl}
                alt="Full Style Comparison Board"
                className="max-w-full max-h-[88vh] object-contain rounded-2xl border-4 border-black shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] bg-white"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic media print overrides — strictly mounted during Reader step */}
      {step === 'reader' && comic && (
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            @page {
              size: ${printSize.toLowerCase()} ${printOrientation};
              margin: 8mm 8mm 8mm 8mm;
            }
            body {
              background: white !important;
              color: black !important;
            }
            .no-print {
              display: none !important;
            }
            .print-only {
              display: block !important;
            }
            .page-break {
              page-break-after: always;
              break-after: page;
            }
          }
        ` }} />
      )}

      {/* Hidden print-only document sheets — strictly mounted during Reader step */}
      {step === 'reader' && comic && (
        <div className={cn("hidden print:block p-4 bg-white text-black min-h-screen", isRTL && "text-right")} dir={isRTL ? 'rtl' : 'ltr'}>
          {printLayout === 'one-per-page' ? (
            /* 1 Cartoon panel per Page - Ideal for high-end storybooks & booklet binders */
            <div className="space-y-0">
              {comic.panels.map((panel, i) => (
                <div 
                  key={i} 
                  className={cn(
                    "page-break h-full flex flex-col justify-between items-center py-6 px-4 bg-white border-8 border-black rounded-[2.5rem] relative max-w-full overflow-hidden mx-auto",
                    // Use suitable sizing limits depending on landscape/portrait choice
                    printOrientation === 'landscape' ? "max-h-[140mm] my-0" : "max-h-[250mm] my-0"
                  )}
                  style={{ boxSizing: 'border-box' }}
                >
                  {/* Comic Page Header */}
                  <div className="w-full flex justify-between items-center bg-black text-[#FFB800] px-4 py-2 rounded-xl mb-4">
                    <span className="text-sm font-black uppercase italic tracking-wide">{comic.title}</span>
                    <span className="text-xs font-black uppercase">
                      {isRTL ? `פאנל ${i + 1} מתוך ${comic.panels.length}` : `Panel ${i + 1} of ${comic.panels.length}`}
                    </span>
                  </div>

                  {/* Centered Image Container */}
                  <div className="w-full max-w-[420px] aspect-square relative border-4 border-black bg-gray-50 rounded-2xl overflow-hidden shadow-md mx-auto my-auto">
                    {panel.imageUrl && (
                      <img 
                        src={panel.imageUrl} 
                        alt="" 
                        className="w-full h-full object-cover" 
                        referrerPolicy="no-referrer"
                      />
                    )}
                    {/* Panel index label in corner */}
                    <div className={cn(
                      "absolute top-3 bg-black text-white px-2.5 py-1 text-xs font-black rounded-lg",
                      isRTL ? "left-3" : "right-3"
                    )}>
                      #{i + 1}
                    </div>

                    {/* Speech bubble overlay if dialogue exists */}
                    {panel.dialogue && (
                      <div 
                        dir={isRTL ? "rtl" : "ltr"}
                        className={cn(
                          "absolute top-4 left-1/2 -translate-x-1/2 max-w-[85%] bg-white border-2 border-black px-3 py-1.5 rounded-2xl shadow-lg",
                          isRTL ? "text-right" : "text-center"
                        )}
                      >
                        <p className={cn("text-xs font-black text-black leading-tight", isRTL ? "font-sans" : "italic")}>
                          "{panel.dialogue}"
                        </p>
                        <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-b-2 border-r-2 border-black rotate-45" />
                      </div>
                    )}
                  </div>

                  {/* Narrative Caption under image */}
                  <div className="w-full border-t-4 border-black border-dashed pt-4 mt-4" dir={isRTL ? "rtl" : "ltr"}>
                    <p className={cn(
                      "text-lg font-bold leading-relaxed text-black/90 px-6",
                      isRTL ? "font-sans text-right" : "font-sans text-center"
                    )}>
                      {panel.caption}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Traditional multi-panel Grid view - dynamic sizing for printable pdf sheets */
            <div>
              <div className="text-center border-b-8 border-black pb-4 mb-8">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#FF6321]">
                  My Comic Story Book
                </span>
                <h1 className="text-4xl font-black uppercase italic mt-1">{comic.title}</h1>
              </div>

              <div className="grid grid-cols-2 gap-6">
                {comic.panels.map((panel, i) => (
                  <div 
                    key={i} 
                    className="border-4 border-black p-4 flex flex-col justify-between shadow-md bg-white rounded-2xl break-inside-avoid"
                  >
                    <div>
                      {/* Grid Panel Header */}
                      <div className="flex justify-between items-center border-b-2 border-black pb-2 mb-3">
                        <span className="text-xs font-black">PANEL #{i + 1}</span>
                        {panel.mood && <span className="text-[10px] bg-black text-white px-1.5 py-0.5 rounded uppercase font-bold">{panel.mood}</span>}
                      </div>

                      {/* Image block */}
                      <div className="aspect-square relative border-2 border-black overflow-hidden rounded-xl bg-gray-50 mb-3">
                        {panel.imageUrl && (
                          <img 
                            src={panel.imageUrl} 
                            alt="" 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                        )}
                        
                        {/* Overlay dialogue if present */}
                        {panel.dialogue && (
                          <div 
                            dir={isRTL ? "rtl" : "ltr"}
                            className={cn(
                              "absolute top-2 left-1/2 -translate-x-1/2 max-w-[90%] bg-white border border-black py-1 px-2 rounded-xl text-[10px] font-black leading-tight shadow-md",
                              isRTL ? "text-right" : "text-center"
                            )}
                          >
                            "{panel.dialogue}"
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Aligned captions */}
                    <div className="border-t-2 border-black pt-2 mt-auto" dir={isRTL ? "rtl" : "ltr"}>
                      <p className={cn("text-xs font-bold leading-relaxed text-black", isRTL ? "text-right" : "text-left")}>
                        {panel.caption}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

