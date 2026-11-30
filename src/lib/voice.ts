import { VoiceGender, VoicePersona } from '../types';

let activeAudio: HTMLAudioElement | null = null;
let activeAudioContext: AudioContext | null = null;
let activeSourceNode: AudioBufferSourceNode | null = null;
let activeSpeakSessionId = 0;
let activeUtteranceRef: SpeechSynthesisUtterance | null = null;

export const VOICE_PERSONA_SAMPLES: Record<string, Record<string, string>> = {
  en: {
    storyteller: "Once upon a time in a magical land far away...",
    child: "Yay! Let's go on a super fun magical adventure!",
    grandparent: "Come sit by me, let me tell you an old bedtime story.",
    grandpa: "Gather 'round, my little ones! Let your old grandpa tell you a grand tale from the old days.",
    grandma: "Come sit close, sweethearts, grandma will tell you a gentle and magical bedtime story.",
    hero: "Have no fear! Courage and justice will always prevail!",
    villain: "Mwahaha! You will never defeat my cunning plan!"
  },
  he: {
    storyteller: "היה היה פעם, בממלכה קסומה ומופלאה...",
    child: "יש! בואו נצא ביחד להרפתקה סודית ומרתקת!",
    grandparent: "שבו קרוב אליי ילדים, אספר לכם סיפור מימים ימימה.",
    grandpa: "שבו קרוב אליי נכדים יקרים, סבא יספר לכם מעשייה מופלאה מימים עברו.",
    grandma: "בואו אליי חמודים שלי, שבו עם סבתא ונקשיב לסיפור קסום ומחמם לב.",
    hero: "אל דאגה! האומץ, הטוב והצדק ינצחו תמיד!",
    villain: "מוחעחעחע! אף אחד לא יצליח לעצור אותי!"
  },
  fr: {
    storyteller: "Il était une fois, dans un pays magique et lointain...",
    child: "Youpi ! Partons pour une grande aventure magique !",
    grandparent: "Approchez-vous, écoutez cette belle histoire d'autrefois.",
    grandpa: "Approchez les enfants, votre vieux grand-père va vous raconter une belle histoire d'antan.",
    grandma: "Venez près de moi, mes trésors, grand-mère vous raconte un conte plein de douceur.",
    hero: "N'ayez crainte ! Le courage et la justice triompheront toujours !",
    villain: "Mouhaha ! Personne ne pourra déjouer mon plan !"
  },
  es: {
    storyteller: "Había una vez, en un reino mágico muy lejano...",
    child: "¡Yupi! ¡Vamos a vivir una gran aventura fantástica!",
    grandparent: "Acérquense con cariño, les contaré una historia inolvidable.",
    grandpa: "Acérquense nietos míos, su viejo abuelo les contará una gran leyenda de antaño.",
    grandma: "Vengan con amor mis pequeños, la abuela les tiene un cuento dulce y maravilloso.",
    hero: "¡No teman! ¡El valor y la justicia siempre vencerán!",
    villain: "¡Jajaja! ¡Nadie podrá detener mi plan malvado!"
  },
  de: {
    storyteller: "Es war einmal in einem fernen, zauberhaften Königreich...",
    child: "Hurra! Lass uns gemeinsam ein tolles Abenteuer erleben!",
    grandparent: "Kommt nah zu mir, ich erzähle euch eine alte Geschichte.",
    grandpa: "Kommt her zu mir, Kinder! Euer alter Opa erzählt euch eine spannende Geschichte von früher.",
    grandma: "Kuschelt euch an, meine Lieben, Oma erzählt euch eine herzerwärmende Gute-Nacht-Geschichte.",
    hero: "Keine Angst! Das Gute und der Mut werden immer siegen!",
    villain: "Mwahaha! Niemand kann meinen finsteren Plan durchkreuzen!"
  }
};

export function stopSpeaking() {
  activeSpeakSessionId++;

  // Stop Web Audio playback cleanly
  if (activeSourceNode) {
    try {
      activeSourceNode.onended = null;
      activeSourceNode.stop();
    } catch (_) {}
    activeSourceNode = null;
  }
  if (activeAudioContext) {
    try {
      if (activeAudioContext.state !== 'closed') {
        activeAudioContext.close();
      }
    } catch (_) {}
    activeAudioContext = null;
  }

  // Stop HTML Audio element
  try {
    if (activeAudio) {
      activeAudio.onended = null;
      activeAudio.onerror = null;
      activeAudio.pause();
      activeAudio.src = '';
      activeAudio = null;
    }
  } catch (_) {}

  // Stop speech synthesis
  try {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    activeUtteranceRef = null;
  } catch (_) {}
}

/**
 * Calculates detune (in cents: 100 cents = 1 semitone), playback rate, and bass boost.
 * Google Translate Hebrew / default TTS audio is female (~210 Hz).
 * For authentic Old Man / Grandpa (סבא), we detune by -480 cents (~4.8 semitones down)
 * and add a low-shelf warm chest filter.
 */
function computeVoiceAcoustics(
  persona: VoicePersona | string = 'storyteller',
  mood: string = 'happy',
  gender: VoiceGender = 'male'
): { detuneCents: number; rate: number; bassDb: number } {
  // Grandpa and Grandma explicitly fix gender
  let effectiveGender: VoiceGender = gender;
  if (persona === 'grandpa') effectiveGender = 'male';
  if (persona === 'grandma') effectiveGender = 'female';

  let detuneCents = 0;
  let rate = 1.0;
  let bassDb = 0;

  switch (persona) {
    case 'grandpa':
      // Authentic elder grandfather: deep, warm, gentle pace (-480 cents, bass boost)
      detuneCents = -480;
      rate = 0.88;
      bassDb = 5.5;
      break;

    case 'grandma':
      // Gentle, caring grandmother: warm, gentle cadence
      detuneCents = -50;
      rate = 0.92;
      bassDb = 1.5;
      break;

    case 'grandparent':
      if (effectiveGender === 'female') {
        detuneCents = -50;
        rate = 0.92;
        bassDb = 1.5;
      } else {
        detuneCents = -480;
        rate = 0.88;
        bassDb = 5.5;
      }
      break;

    case 'child':
      // Playful high child tone (+420 cents, energetic tempo)
      detuneCents = 420;
      rate = 1.18;
      bassDb = -2.0;
      break;

    case 'villain':
      // Deep menacing growl (-620 cents, low resonant rumble)
      detuneCents = -620;
      rate = 0.84;
      bassDb = 6.0;
      break;

    case 'hero':
      if (effectiveGender === 'male') {
        detuneCents = -240;
        rate = 1.10;
        bassDb = 3.0;
      } else {
        detuneCents = 30;
        rate = 1.10;
        bassDb = 0.5;
      }
      break;

    case 'storyteller':
    default:
      if (effectiveGender === 'male') {
        detuneCents = -260; // warm baritone male storyteller
        rate = 1.02;
        bassDb = 3.5;
      } else {
        detuneCents = 0; // natural female storyteller
        rate = 1.04;
        bassDb = 0;
      }
      break;
  }

  // Adjust tempo slightly by panel mood
  if (mood === 'sad') rate *= 0.93;
  else if (mood === 'happy') rate *= 1.05;
  else if (mood === 'scary' || mood === 'suspenseful') rate *= 0.92;
  else if (mood === 'action' || mood === 'heroic') rate *= 1.06;

  return {
    detuneCents,
    rate: Math.min(1.4, Math.max(0.75, rate)),
    bassDb
  };
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

export function previewVoicePersona(
  persona: VoicePersona | string = 'storyteller',
  lang: string = 'en',
  onEnd?: () => void,
  gender: VoiceGender = 'male'
) {
  const langKey = (lang || 'en').toLowerCase().slice(0, 2);
  const sampleLang = VOICE_PERSONA_SAMPLES[langKey] || VOICE_PERSONA_SAMPLES['en'];
  const text = sampleLang[persona] || sampleLang['storyteller'];
  speak(text, lang, 'happy', persona as VoicePersona, onEnd, gender);
}

export function speak(
  text: string,
  language: string,
  mood: string,
  persona: VoicePersona | string = 'storyteller',
  onEnd?: () => void,
  gender: VoiceGender = 'male'
) {
  const cleanText = (text || '').trim();
  if (!cleanText) {
    if (onEnd) onEnd();
    return;
  }

  // Cancel any previous speech session cleanly
  stopSpeaking();
  const currentSessionId = activeSpeakSessionId;

  const acoustics = computeVoiceAcoustics(persona, mood, gender);

  // Primary strategy: Server-proxied MP3 TTS (/api/tts)
  fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: cleanText, lang: language }),
  })
    .then(async (res) => {
      if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
      return res.json();
    })
    .then(async (data) => {
      if (currentSessionId !== activeSpeakSessionId) return;
      if (!data?.audioDataUrl) throw new Error('No audioDataUrl returned');

      // Attempt high-fidelity pitch shifting via Web Audio API
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          const base64Data = data.audioDataUrl.split(',')[1] || data.audioDataUrl;
          const arrayBuf = base64ToArrayBuffer(base64Data);

          const audioCtx = new AudioContextClass();
          activeAudioContext = audioCtx;

          const audioBuffer = await audioCtx.decodeAudioData(arrayBuf);
          if (currentSessionId !== activeSpeakSessionId) {
            audioCtx.close();
            return;
          }

          const source = audioCtx.createBufferSource();
          source.buffer = audioBuffer;
          source.playbackRate.value = acoustics.rate;
          if (source.detune) {
            source.detune.value = acoustics.detuneCents;
          }

          // Warm chest resonance low-shelf filter for elder / male voices
          if (acoustics.bassDb !== 0) {
            const filter = audioCtx.createBiquadFilter();
            filter.type = 'lowshelf';
            filter.frequency.value = 320;
            filter.gain.value = acoustics.bassDb;

            source.connect(filter);
            filter.connect(audioCtx.destination);
          } else {
            source.connect(audioCtx.destination);
          }

          activeSourceNode = source;
          source.onended = () => {
            if (currentSessionId !== activeSpeakSessionId) return;
            activeSourceNode = null;
            if (onEnd) onEnd();
          };

          source.start(0);
          return;
        }
      } catch (audioCtxErr) {
        console.warn('Web Audio API pitch shift failed, falling back to HTMLAudioElement:', audioCtxErr);
      }

      // Fallback: standard HTMLAudioElement
      const audio = new Audio(data.audioDataUrl);
      activeAudio = audio;

      try {
        audio.preservesPitch = false;
        (audio as any).mozPreservesPitch = false;
        (audio as any).webkitPreservesPitch = false;
      } catch (_) {}

      audio.playbackRate = acoustics.rate;

      audio.onended = () => {
        if (currentSessionId !== activeSpeakSessionId) return;
        activeAudio = null;
        if (onEnd) onEnd();
      };

      audio.onerror = () => {
        if (currentSessionId !== activeSpeakSessionId) return;
        activeAudio = null;
        fallbackBrowserSpeak(cleanText, language, mood, persona, currentSessionId, onEnd, gender);
      };

      audio.play().catch(() => {
        if (currentSessionId !== activeSpeakSessionId) return;
        activeAudio = null;
        fallbackBrowserSpeak(cleanText, language, mood, persona, currentSessionId, onEnd, gender);
      });
    })
    .catch(() => {
      if (currentSessionId !== activeSpeakSessionId) return;
      fallbackBrowserSpeak(cleanText, language, mood, persona, currentSessionId, onEnd, gender);
    });
}

function fallbackBrowserSpeak(
  text: string,
  language: string,
  mood: string,
  persona: VoicePersona | string,
  sessionId: number,
  onEnd?: () => void,
  gender: VoiceGender = 'male'
) {
  try {
    if (typeof window === 'undefined' || !window.speechSynthesis || !text) {
      if (onEnd) onEnd();
      return;
    }

    window.speechSynthesis.cancel();
    window.speechSynthesis.resume();

    const hasHebrew = /[\u0590-\u05FF]/.test(text);
    const targetLang = hasHebrew
      ? 'he-IL'
      : language === 'he'
      ? 'he-IL'
      : language === 'fr'
      ? 'fr-FR'
      : language === 'es'
      ? 'es-ES'
      : language === 'de'
      ? 'de-DE'
      : 'en-US';

    setTimeout(() => {
      if (sessionId !== activeSpeakSessionId) return;
      const utterance = new SpeechSynthesisUtterance(text);
      activeUtteranceRef = utterance;
      utterance.lang = targetLang;

      const effectiveGender = (persona === 'grandpa' ? 'male' : persona === 'grandma' ? 'female' : gender || 'male');

      const voices = window.speechSynthesis.getVoices() || [];
      const langPrefix = targetLang.split('-')[0].toLowerCase();
      const langVoices = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));

      if (langVoices.length > 0) {
        // Try finding matching gender voice if possible
        const isMaleVoiceName = (name: string) => /david|guy|asaf|mark|george|stefan|male|thomas|martin|alain/i.test(name);
        const isFemaleVoiceName = (name: string) => /hila|zira|heera|female|hazel|julie|marie|laura|anna/i.test(name);

        const matchedVoice = langVoices.find((v) =>
          effectiveGender === 'male' ? isMaleVoiceName(v.name) : isFemaleVoiceName(v.name)
        ) || langVoices[0];

        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }
      }

      switch (persona) {
        case 'grandpa':
          utterance.pitch = 0.65;
          utterance.rate = 0.88;
          break;
        case 'grandma':
          utterance.pitch = 0.95;
          utterance.rate = 0.92;
          break;
        case 'grandparent':
          utterance.pitch = effectiveGender === 'male' ? 0.65 : 0.95;
          utterance.rate = 0.90;
          break;
        case 'child':
          utterance.pitch = 1.38;
          utterance.rate = 1.18;
          break;
        case 'hero':
          utterance.pitch = effectiveGender === 'male' ? 0.90 : 1.08;
          utterance.rate = 1.12;
          break;
        case 'villain':
          utterance.pitch = 0.55;
          utterance.rate = 0.84;
          break;
        default:
          utterance.pitch = effectiveGender === 'male' ? 0.88 : 1.02;
          utterance.rate = 1.02;
      }

      if (mood === 'heroic') utterance.pitch *= 1.06;
      else if (mood === 'scary') utterance.pitch *= 0.86;
      else if (mood === 'sad') utterance.rate *= 0.88;
      else if (mood === 'happy') utterance.pitch *= 1.08;

      utterance.onend = () => {
        if (sessionId !== activeSpeakSessionId) return;
        activeUtteranceRef = null;
        if (onEnd) onEnd();
      };

      utterance.onerror = () => {
        if (sessionId !== activeSpeakSessionId) return;
        activeUtteranceRef = null;
        if (onEnd) onEnd();
      };

      window.speechSynthesis.speak(utterance);
    }, 60);
  } catch (error) {
    console.error("Speech synthesis fallback failed:", error);
    if (onEnd) onEnd();
  }
}

export function playComicSound(_mood?: string) {
  // Completely disabled per user request: no sound effect or beep when starting to play
}
