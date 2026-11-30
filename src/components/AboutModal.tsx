import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  X, 
  Sparkles, 
  Code2, 
  Mail, 
  Cpu, 
  ShieldCheck, 
  FileText, 
  BookOpen, 
  Layers, 
  Palette, 
  Volume2, 
  Database,
  Printer,
  Heart
} from 'lucide-react';
import { cn } from '../lib/utils';
import { Language } from '../types';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLanguage: Language;
  versionNumber: string;
  buildNumber: string;
}

type TabKey = 'description' | 'developer' | 'tech' | 'license';

export const AboutModal: React.FC<AboutModalProps> = ({
  isOpen,
  onClose,
  currentLanguage,
  versionNumber,
  buildNumber
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('description');
  const descLang = currentLanguage;

  if (!isOpen) return null;

  const isRTL = descLang === 'he';

  const descriptions: Record<Language, {
    title: string;
    tagline: string;
    flowTitle: string;
    flow: string;
    features: Array<{ icon: string; title: string; desc: string }>;
    summary: string;
  }> = {
    en: {
      title: "About ComicsKido AIStudio",
      tagline: "The AI-Powered Personalized Comic Book Studio for Children, Parents & Educators",
      flowTitle: "Product Creation Flow",
      flow: "Landing → Story Writing → Character Casting → Style & Panels → AI Generating → Interactive Reader",
      features: [
        {
          icon: "✍️",
          title: "AI Story Decomposition",
          desc: "Transforms simple story prompts or child ideas into a structured, cinematic multi-panel comic script with tailored scenes, moods, camera framing, and dialogue."
        },
        {
          icon: "📸",
          title: "Child Hero Casting & Likeness",
          desc: "Cast real kids into the story via photo upload or live camera capture. Includes ultra-fast comic avatar filters (<50ms) and high-fidelity AI character portraits."
        },
        {
          icon: "🎨",
          title: "11 Distinct Art Styles",
          desc: "Vibrant & Heroic, Super Colorful, Hand-Drawn Sketch, Watercolor, Noir Mystery, Golden Age Classic, Manga, Tintin Ligne Claire, Asterix European, Marvel Modern, and DC Classic Action."
        },
        {
          icon: "🎭",
          title: "Theatrical Voice Narration & SFX",
          desc: "Synchronized speech synthesis with distinct voice personas (Storyteller, Child, Grandparent, Hero, Villain) and dynamic mood-based comic sound effects."
        },
        {
          icon: "🔒",
          title: "100% Client-Side Privacy",
          desc: "Children's photos, family adventures, and generated comics are stored entirely on the user's browser using HTML5 IndexedDB storage. Zero cloud photo retention."
        },
        {
          icon: "🖨️",
          title: "Print & Export Ready",
          desc: "Export books to print-ready single-page or grid PDFs, download high-definition PNG panels, or download the entire comic as a ZIP archive."
        }
      ],
      summary: "ComicsKido bridges childhood imagination with generative AI to make every child the heroic protagonist of their own story."
    },
    he: {
      title: "אודות קומיקס-קידו (ComicsKido)",
      tagline: "סטודיו קומיקס מותאם אישית מבוסס AI לילדים, הורים ומחנכים",
      flowTitle: "תהליך היצירה בסטודיו",
      flow: "דף הבית ← כתיבת עלילה ← ליהוק דמויות ← בחירת סגנון ← איור AI ← קורא קומיקס תיאטרלי",
      features: [
        {
          icon: "✍️",
          title: "פירוק ותסרוט עלילה חכם",
          desc: "הפיכת כל רעיון לסיפור או השראה של הילד לתסריט קומיקס רב-סצנות מקצועי הכולל תיאורי פאנלים, זוויות צילום, מצבי רוח ובועות דיבור."
        },
        {
          icon: "📸",
          title: "ליהוק הילד כגיבור הקומיקס",
          desc: "העלאת תמונות אמיתיות מהמצלמה או מהגלריה ליצירת אווטאר קומיקס מותאם אישית, תוך שמירה מלאה על תווי הפנים של הילד בכל הפאנלים."
        },
        {
          icon: "🎨",
          title: "11 סגנונות איור קומיקס אותנטיים",
          desc: "צבעוני וגיבורי, סופר צבעוני, ציור ידני, צבעי מים, נואר מסתורי, עידן הזהב, מנגה יפנית, קו נקי (טינטין), אירופאי (אסטריקס), מארוול מודרני, ו-DC קלאסי."
        },
        {
          icon: "🎭",
          title: "תיאטרון הקראה קולית ואפקטים",
          desc: "הקראת סיפורים אוטומטית ומסונכרנת עם קריינים מותאמים (מספר סיפורים, ילד, סבא/סבתא, גיבור-על, נבל) בליווי אפקטים קוליים חיים."
        },
        {
          icon: "🔒",
          title: "100% פרטיות מקומית לילדים",
          desc: "תמונות הילדים והספרים השמורים מאוחסנים בלעדית בדפדפן המקומי שלכם (IndexedDB בנפח 500MB). ללא שמירה בענן וללא מעקב."
        },
        {
          icon: "🖨️",
          title: "הדפסה וייצוא ספרי קומיקס",
          desc: "הדפסה מלאה בפורמט PDF (ספר עמוד אחר עמוד או רשת פאנלים), שמירת תמונות PNG איכותיות, והורדת כל חוברת הקומיקס בקובץ ZIP."
        }
      ],
      summary: "קומיקס-קידו מחבר בין עולם הדמיון של הילדים לעוצמת הבינה המלאכותית כדי להפוך כל ילד וילדה לגיבורי-על אמיתיים!"
    },
    fr: {
      title: "À propos de ComicsKido AIStudio",
      tagline: "Le studio de bande dessinée personnalisé par IA pour enfants, parents et éducateurs",
      flowTitle: "Parcours de création",
      flow: "Accueil → Histoire → Casting → Style & Cases → Génération IA → Lecteur interactif",
      features: [
        {
          icon: "✍️",
          title: "Découpage d'histoire par IA",
          desc: "Transforme n'importe quelle idée d'enfant en scénario de bande dessinée complet avec dialogues, cadrages et ambiance émotionnelle."
        },
        {
          icon: "📸",
          title: "Casting photo des enfants",
          desc: "Importez les photos réelles de vos enfants pour créer des avatars BD instantanés (<50ms) ou des portraits peints par IA."
        },
        {
          icon: "🎨",
          title: "11 Styles artistiques authentiques",
          desc: "Héroïque, Coloré, Croquis au crayon, Aquarelle, Noir & Blanc, Âge d'Or, Manga, Ligne Claire (Tintin), Franco-Belge (Astérix), Marvel et DC."
        },
        {
          icon: "🎭",
          title: "Narration théâtrale et bruitages",
          desc: "Synthèse vocale synchronisée multi-personnages (conteur, enfant, grand-parent, héros, vilain) et effets sonores adaptés."
        },
        {
          icon: "🔒",
          title: "Confidentialité 100% locale",
          desc: "Les photographies et les histoires restent strictement dans votre navigateur grâce au stockage local IndexedDB."
        },
        {
          icon: "🖨️",
          title: "Export & Impression PDF",
          desc: "Exportez vos albums prêts pour impression en PDF pleine page, téléchargez chaque case en PNG ou tout l'album en ZIP."
        }
      ],
      summary: "ComicsKido associe l'imagination enfantine à la puissance de l'IA pour faire de chaque enfant le héros de sa propre aventure."
    },
    es: {
      title: "Acerca de ComicsKido AIStudio",
      tagline: "El estudio de cómics personalizado con IA para niños, familias y educadores",
      flowTitle: "Flujo de Creación",
      flow: "Inicio → Historia → Reparto → Estilo y Viñetas → Generación IA → Lector interactivo",
      features: [
        {
          icon: "✍️",
          title: "Guionización por Inteligencia Artificial",
          desc: "Convierte cualquier idea infantil en un cómic con viñetas estructuradas, encuadres cinemáticos y bocadillos de diálogo."
        },
        {
          icon: "📸",
          title: "Casting de Niños como Superhéroes",
          desc: "Usa fotos reales para transformar a los pequeños en avatares de cómic instantáneos (<50ms) o retratos generados por IA."
        },
        {
          icon: "🎨",
          title: "11 Estilos Artísticos de Cómic",
          desc: "Colorido heroico, boceto a mano, acuarela, misterio noir, época dorada, manga, línea clara (Tintín), europeo (Astérix), Marvel y DC."
        },
        {
          icon: "🎭",
          title: "Narración con Voces y Efectos de Sonido",
          desc: "Lectura teatralizada con voces personalizables (narrador, niño, abuelo, héroe, villano) y efectos sonoros interactivos."
        },
        {
          icon: "🔒",
          title: "Privacidad 100% Local en tu Navegador",
          desc: "Las fotos de los niños y los cómics se guardan en el almacenamiento local IndexedDB de tu navegador. Sin subida a la nube."
        },
        {
          icon: "🖨️",
          title: "Impresión y Exportación Lista",
          desc: "Exporta libros de cómic a PDF de alta resolución, guarda imágenes individuales en PNG o descarga todo en un archivo ZIP."
        }
      ],
      summary: "ComicsKido une la fantasía de la infancia con la IA generativa para que cada niño sea el protagonista de su propio cómic."
    },
    de: {
      title: "Über ComicsKido AIStudio",
      tagline: "Das KI-gestützte Comic-Studio für Kinder, Eltern und Schulen",
      flowTitle: "Erstellungsprozess",
      flow: "Startseite → Geschichte → Rollenbesetzung → Stil & Layout → KI-Generierung → Interaktiver Reader",
      features: [
        {
          icon: "✍️",
          title: "KI-Story-Dekonstruktion",
          desc: "Verwandelt Kindergeschichten in professionelle Comic-Panels mit passenden Stimmungen, Sprechblasen und Regieanweisungen."
        },
        {
          icon: "📸",
          title: "Kinder als Hauptfiguren besetzen",
          desc: "Echte Fotos hochladen und sofort in Comic-Avatare (<50ms) oder detaillierte KI-Porträts für das ganze Abenteuer umwandeln."
        },
        {
          icon: "🎨",
          title: "11 Authentische Comic-Kunststile",
          desc: "Farbenfroh & Heroisch, Buntstift-Skizze, Aquarell, Noir-Krimi, Golden Age, Manga, Ligne Claire (Tim & Struppi), Asterix, Marvel und DC."
        },
        {
          icon: "🎭",
          title: "Theatralische Sprachausgabe & Soundeffekte",
          desc: "Synchronisierte Mehrstimmen-Lesung (Erzähler, Kind, Großeltern, Held, Bösewicht) mit interaktiven Comic-Soundeffekten."
        },
        {
          icon: "🔒",
          title: "100% Lokaler Datenschutz",
          desc: "Kinderfotos und Comic-Bücher werden ausschließlich lokal im Browser (IndexedDB) gespeichert. Keine Cloud-Speicherung."
        },
        {
          icon: "🖨️",
          title: "Druckfertiger PDF- & ZIP-Export",
          desc: "Druckfertige PDFs für Buchbindung, hochauflösende PNG-Bilder für jedes Panel oder das komplette Comic als ZIP-Archiv."
        }
      ],
      summary: "ComicsKido verbindet kindliche Vorstellungskraft mit generativer KI, damit jedes Kind der Held seiner eigenen Geschichte wird."
    }
  };

  const developerSection: Record<Language, {
    title: string;
    role: string;
    status: string;
    emailLabel: string;
    runtimeLabel: string;
    runtimeVal: string;
    platformLabel: string;
    licenseLabel: string;
    licenseVal: string;
  }> = {
    en: {
      title: "MoreLogix Studio",
      role: "Creator, Lead Architecture & AI Engineering — ComicsKido AIStudio",
      status: "🟢 Active Maintainer & Open Source Core",
      emailLabel: "Direct Contact Email",
      runtimeLabel: "Target Runtime",
      runtimeVal: "Node 20+ / Modern Browsers",
      platformLabel: "Platform",
      licenseLabel: "License",
      licenseVal: "Open Source (Apache 2.0)"
    },
    he: {
      title: "סטודיו MoreLogix (MoreLogix Studio)",
      role: "יוצר, ארכיטקטורה ראשית והנדסת AI — ComicsKido AIStudio",
      status: "🟢 מפתח פעיל וגרעין קוד פתוח",
      emailLabel: "כתובת דוא״ל ישירה",
      runtimeLabel: "סביבת ריצה",
      runtimeVal: "Node 20+ / דפדפנים מודרניים",
      platformLabel: "פלטפורמה",
      licenseLabel: "רישיון",
      licenseVal: "קוד פתוח (Apache 2.0)"
    },
    fr: {
      title: "Studio MoreLogix",
      role: "Créateur, Architecture Principale & Ingénierie IA — ComicsKido AIStudio",
      status: "🟢 Mainteneur Actif & Cœur Open Source",
      emailLabel: "Email de contact direct",
      runtimeLabel: "Environnement d'exécution",
      runtimeVal: "Node 20+ / Navigateurs modernes",
      platformLabel: "Plateforme",
      licenseLabel: "Licence",
      licenseVal: "Open Source (Apache 2.0)"
    },
    es: {
      title: "Estudio MoreLogix",
      role: "Creador, Arquitectura Principal e Ingeniería de IA — ComicsKido AIStudio",
      status: "🟢 Mantenedor Activo y Núcleo de Código Abierto",
      emailLabel: "Correo Electrónico de Contacto Directo",
      runtimeLabel: "Entorno de Ejecución",
      runtimeVal: "Node 20+ / Navegadores modernos",
      platformLabel: "Plataforma",
      licenseLabel: "Licencia",
      licenseVal: "Código Abierto (Apache 2.0)"
    },
    de: {
      title: "MoreLogix Studio",
      role: "Urheber, Leitende Architektur & KI-Entwicklung — ComicsKido AIStudio",
      status: "🟢 Aktiver Maintainer & Open-Source-Kern",
      emailLabel: "Direkte Kontakt-E-Mail",
      runtimeLabel: "Laufzeitumgebung",
      runtimeVal: "Node 20+ / Moderne Browser",
      platformLabel: "Plattform",
      licenseLabel: "Lizenz",
      licenseVal: "Open Source (Apache 2.0)"
    }
  };

  const techSection: Record<Language, {
    frontendTitle: string;
    backendTitle: string;
    aiTitle: string;
    storageTitle: string;
    items: {
      frontend: string[];
      backend: string[];
      ai: string[];
      storage: string[];
    };
  }> = {
    en: {
      frontendTitle: "Frontend & UI Architecture",
      backendTitle: "Backend & API Security",
      aiTitle: "AI Engines & Diffusion Models",
      storageTitle: "Storage, Audio & Export",
      items: {
        frontend: [
          "React 19.0.1: Modern React with Hooks & Suspense",
          "TypeScript 5.8: Strict typing across types, APIs, and models",
          "Vite 6.2: Ultra-fast HMR and ESM build pipeline",
          "Tailwind CSS 4: High-performance atomic utility styling",
          "Motion (motion/react 12.23): Smooth fluid 60fps spring animations",
          "Lucide React: Clean vector iconography"
        ],
        backend: [
          "Express BFF (server.ts): Dedicated backend proxy service on port 3000",
          "Token & Key Isolation: All AI keys kept strictly server-side",
          "Live Ledger: Real-time production cost ledger & token tracker",
          "Rate Limiter & Fallback Engine: Safe sub-model retry mechanisms"
        ],
        ai: [
          "Google Gemini: 3.1 Flash Image (Nano Banana 2), 2.1, 3 Pro",
          "Gemini Story LLM: 3.6 Flash, 3.8 Flash, 3.7 Flash, 3.1 Pro",
          "Hugging Face: FLUX.1 Schnell (Black Forest Labs via ZeroGPU)",
          "Pollinations AI: FLUX, Sana, Turbo models"
        ],
        storage: [
          "HTML5 IndexedDB: High-capacity client-side comic library (500MB)",
          "Web Speech Synthesis: Multi-character browser voice narration & pitch modulation",
          "jsPDF & html2canvas: Book-binding single-page & grid PDF export",
          "JSZip: Batch archive packaging for panel image collections"
        ]
      }
    },
    he: {
      frontendTitle: "ארכיטקטורת ממשק משתמש (Frontend)",
      backendTitle: "שרת ואבטחת ממשקי API (Backend)",
      aiTitle: "מנועי בינה מלאכותית ומודלי דיפוזיה",
      storageTitle: "אחסון, סאונד וייצוא קבצים",
      items: {
        frontend: [
          "React 19.0.1: ריאקט מודרני עם Hooks ו-Suspense",
          "TypeScript 5.8: בקרת טיפוסים קפדנית בכל המודלים וה-APIs",
          "Vite 6.2: סביבת בנייה ו-HMR מהירה במיוחד",
          "Tailwind CSS 4: עיצוב אטומי מודרני ומותאם לטאבלט ולמובייל",
          "Motion (motion/react): אנימציות קפיציות חלקות ב-60fps",
          "Lucide React: ספריית אייקונים וקטוריים עשירה"
        ],
        backend: [
          "Express BFF (server.ts): שרת פרוקסי מאובטח בפורט 3000",
          "בידוד מפתחות וסודות: כל מפתחות ה-AI נשמרים בצד השרת בלבד",
          "יומן עלויות וטוקנים: מעקב בזמן אמת אחר שימוש ועלויות מודלים",
          "בקרת עומסים ומנגנון עקיפה בטוח: הגנה מפני קריסות ומגבלות קצב"
        ],
        ai: [
          "Google Gemini: מודלי תמונה 3.1 Flash (ננו-בננה 2), 2.1 ו-3 Pro",
          "Gemini Story LLM: תסרוט עלילה עם מודלי 3.6 Flash, 3.8 Flash ו-3.1 Pro",
          "Hugging Face: מודל FLUX.1 Schnell של Black Forest Labs",
          "Pollinations AI: מודלי FLUX, Sana ו-Turbo לבחירת המשתמש"
        ],
        storage: [
          "HTML5 IndexedDB: ספריית קומיקס מקומית בדפדפן בנפח 500MB",
          "Web Speech Synthesis: קריינות קולית תיאטרלית רב-דמויות ואפקטי סאונד",
          "jsPDF ו-html2canvas: הפקת ספרי קומיקס מלאים ב-PDF להדפסה",
          "JSZip: אריזת כל תמונות הפאנלים לקובץ ZIP מלא"
        ]
      }
    },
    fr: {
      frontendTitle: "Architecture Frontend & Interface",
      backendTitle: "Serveur Backend & Sécurité API",
      aiTitle: "Moteurs d'IA et Modèles de Diffusion",
      storageTitle: "Stockage, Audio et Exportation",
      items: {
        frontend: [
          "React 19.0.1: React moderne avec Hooks et Suspense",
          "TypeScript 5.8: Typage strict sur l'ensemble de l'application",
          "Vite 6.2: Pipeline de build ESM et HMR ultra-rapide",
          "Tailwind CSS 4: Stylisation atomique optimisée pour tablettes et mobiles",
          "Motion (motion/react 12.23): Animations fluides 60fps",
          "Lucide React: Iconographie vectorielle moderne"
        ],
        backend: [
          "Express BFF (server.ts): Service proxy backend dédié sur le port 3000",
          "Isolation des clés API: Tous les jetons d'accès restent côté serveur",
          "Grand livre en direct: Suivi en temps réel des coûts et jetons consommés",
          "Limiteur de débit et mécanismes de reprise sécurisés"
        ],
        ai: [
          "Google Gemini: 3.1 Flash Image (Nano Banana 2), 2.1, 3 Pro",
          "Gemini Story LLM: Découpage narratif avec 3.6 Flash, 3.8 Flash, 3.1 Pro",
          "Hugging Face: FLUX.1 Schnell (Black Forest Labs via ZeroGPU)",
          "Pollinations AI: Modèles FLUX, Sana et Turbo"
        ],
        storage: [
          "HTML5 IndexedDB: Bibliothèque locale haute capacité (500 Mo)",
          "Web Speech Synthesis: Narration vocale multi-personnages et bruitages",
          "jsPDF & html2canvas: Export PDF pour impression page par page ou grille",
          "JSZip: Téléchargement groupé des cases en archive ZIP"
        ]
      }
    },
    es: {
      frontendTitle: "Arquitectura Frontend e Interfaz",
      backendTitle: "Servidor Backend y Seguridad de API",
      aiTitle: "Motores de IA y Modelos de Difusión",
      storageTitle: "Almacenamiento, Audio y Exportación",
      items: {
        frontend: [
          "React 19.0.1: React moderno con Hooks y Suspense",
          "TypeScript 5.8: Tipado estricto en toda la aplicación",
          "Vite 6.2: Compilación y recarga en caliente ultra-rápida con HMR",
          "Tailwind CSS 4: Estilizado atómico adaptable para tabletas y móviles",
          "Motion (motion/react 12.23): Animaciones fluidas a 60fps",
          "Lucide React: Iconografía vectorial limpia"
        ],
        backend: [
          "Express BFF (server.ts): Servicio proxy backend seguro en el puerto 3000",
          "Aislamiento de Claves: Todos los tokens de IA se guardan en el servidor",
          "Libro de Registro en Vivo: Rastreo de costes y tokens en tiempo real",
          "Limitador de Tasa y Motor de Reintento seguro ante fallos"
        ],
        ai: [
          "Google Gemini: 3.1 Flash Image (Nano Banana 2), 2.1, 3 Pro",
          "Gemini Story LLM: Guionización con 3.6 Flash, 3.8 Flash, 3.1 Pro",
          "Hugging Face: FLUX.1 Schnell (Black Forest Labs mediante ZeroGPU)",
          "Pollinations AI: Modelos FLUX, Sana y Turbo"
        ],
        storage: [
          "HTML5 IndexedDB: Biblioteca de cómics local en el navegador (500 MB)",
          "Web Speech Synthesis: Narración teatral con múltiples voces y efectos",
          "jsPDF y html2canvas: Exportación a PDF listo para encuadernar e imprimir",
          "JSZip: Descarga de todas las viñetas en archivo comprimido ZIP"
        ]
      }
    },
    de: {
      frontendTitle: "Frontend-Architektur & Benutzeroberfläche",
      backendTitle: "Backend-Server & API-Sicherheit",
      aiTitle: "KI-Engines & Diffusionsmodelle",
      storageTitle: "Speicher, Audio & Dateiexport",
      items: {
        frontend: [
          "React 19.0.1: Modernes React mit Hooks und Suspense",
          "TypeScript 5.8: Strikte Typisierung für alle Typen, APIs und Modelle",
          "Vite 6.2: Blitzschnelle HMR- und ESM-Build-Pipeline",
          "Tailwind CSS 4: Atomares Styling, optimiert für Touchscreens und Tablets",
          "Motion (motion/react 12.23): Flüssige 60fps-Federanimationen",
          "Lucide React: Saubere Vektor-Iconografie"
        ],
        backend: [
          "Express BFF (server.ts): Dedizierter Backend-Proxydienst auf Port 3000",
          "Schlüssel-Isolation: Alle KI-Schlüssel bleiben strikt auf dem Server",
          "Live-Kostenbuch: Echtzeitüberwachung von API-Kosten und Token-Verbrauch",
          "Rate-Limiter & sichere Fallback-Mechanismen bei Ausfällen"
        ],
        ai: [
          "Google Gemini: 3.1 Flash Image (Nano Banana 2), 2.1, 3 Pro",
          "Gemini Story LLM: Skriptgenerierung mit 3.6 Flash, 3.8 Flash, 3.1 Pro",
          "Hugging Face: FLUX.1 Schnell (Black Forest Labs über ZeroGPU)",
          "Pollinations AI: FLUX-, Sana- und Turbo-Modelle"
        ],
        storage: [
          "HTML5 IndexedDB: Lokale Comic-Bibliothek im Browser (500 MB)",
          "Web Speech Synthesis: Theatralische Mehrstimmen-Lesung mit Soundeffekten",
          "jsPDF & html2canvas: Druckfertiger Buch-PDF-Export (Einzelseite & Raster)",
          "JSZip: Stapel-Download aller Comic-Bilder als ZIP-Archiv"
        ]
      }
    }
  };

  const licenseSection: Record<Language, {
    title: string;
    badge: string;
    copyright: string;
    notice: string;
    summary: string;
    docsTitle: string;
    hub: string;
    terms: string;
    privacy: string;
    licenses: string;
    licensing: string;
    notices: string;
  }> = {
    en: {
      title: "Apache License, Version 2.0",
      badge: "Open Source (Apache 2.0)",
      copyright: "Copyright © 2026 ComicsKido AIStudio Contributors.",
      notice: "Licensed under the Apache License, Version 2.0 (the \"License\"); you may not use this file except in compliance with the License. You may obtain a copy of the License at:",
      summary: "ComicsKido is free and open-source software built with respect for child safety, user privacy, and creative expression.",
      docsTitle: "Official Legal Documents",
      hub: "Legal Hub",
      terms: "Terms of Use",
      privacy: "Privacy & Data Safety",
      licenses: "Open-Source Licenses",
      licensing: "Licensing",
      notices: "Legal Notices"
    },
    he: {
      title: "רישיון תוכנה פתוח Apache License, גרסה 2.0",
      badge: "קוד פתוח (Apache 2.0)",
      copyright: "כל הזכויות שמורות © 2026 לתורמי פרויקט ComicsKido AIStudio.",
      notice: "מופץ ומורשה ברישיון Apache License, גרסה 2.0. הנכם רשאים להשתמש בתוכנה זו בהתאם לתנאי הרישיון. לקריאת תנאי הרישיון המלאים:",
      summary: "קומיקס-קידו הינה תוכנה חופשית ובקוד פתוח, שנבנתה מתוך כבוד מלא לבטיחות ילדים, פרטיות המשפחה וחופש היצירה והדמיון.",
      docsTitle: "מסמכים משפטיים רשמיים",
      hub: "מרכז משפטי",
      terms: "תנאי שימוש",
      privacy: "פרטיות ובטיחות נתונים",
      licenses: "רישיונות קוד פתוח",
      licensing: "רישוי",
      notices: "הודעות משפטיות"
    },
    fr: {
      title: "Licence Apache, Version 2.0",
      badge: "Open Source (Apache 2.0)",
      copyright: "Tous droits réservés © 2026 Contributeurs de ComicsKido AIStudio.",
      notice: "Distribué sous licence Apache License, Version 2.0. Vous ne pouvez utiliser ce logiciel que conformément aux conditions de la licence:",
      summary: "ComicsKido est un logiciel libre et open-source conçu dans le respect absolu de la sécurité des enfants et de la vie privée.",
      docsTitle: "Documents juridiques officiels",
      hub: "Hub juridique",
      terms: "Conditions d'utilisation",
      privacy: "Confidentialité & données",
      licenses: "Licences open source",
      licensing: "Licences produit",
      notices: "Mentions légales"
    },
    es: {
      title: "Licencia Apache, Versión 2.0",
      badge: "Código Abierto (Apache 2.0)",
      copyright: "Copyright © 2026 Colaboradores de ComicsKido AIStudio.",
      notice: "Distribuido bajo la Licencia Apache, Versión 2.0. Solo puede usar este software de conformidad con los términos de la licencia:",
      summary: "ComicsKido es software libre y de código abierto creado con absoluto respeto a la seguridad infantil y la privacidad familiar.",
      docsTitle: "Documentos legales oficiales",
      hub: "Centro legal",
      terms: "Términos de uso",
      privacy: "Privacidad y datos",
      licenses: "Licencias open source",
      licensing: "Licenciamiento",
      notices: "Avisos legales"
    },
    de: {
      title: "Apache-Lizenz, Version 2.0",
      badge: "Open Source (Apache 2.0)",
      copyright: "Urheberrecht © 2026 ComicsKido AIStudio Mitwirkende.",
      notice: "Lizenziert unter der Apache-Lizenz, Version 2.0. Sie dürfen diese Software nur in Übereinstimmung mit der Lizenz verwenden:",
      summary: "ComicsKido ist freie Open-Source-Software, die mit größtem Respekt für Kindersicherheit, Datenschutz und Kreativität entwickelt wurde.",
      docsTitle: "Offizielle Rechtsdokumente",
      hub: "Rechtliches",
      terms: "Nutzungsbedingungen",
      privacy: "Datenschutz & Datensicherheit",
      licenses: "Open-Source-Lizenzen",
      licensing: "Lizenzierung",
      notices: "Rechtliche Hinweise"
    }
  };

  const footerLabels: Record<Language, {
    slogan: string;
    close: string;
  }> = {
    en: { slogan: "Child Safe & Privacy First", close: "Close ✕" },
    he: { slogan: "בטוח לילדים ופרטיות מקומית מלאה", close: "סגור ✕" },
    fr: { slogan: "100% sécurisé pour enfants & privé", close: "Fermer ✕" },
    es: { slogan: "Seguro para niños y 100% privado", close: "Cerrar ✕" },
    de: { slogan: "Kindersicher & 100% lokaler Datenschutz", close: "Schließen ✕" }
  };

  const currentDesc = descriptions[descLang] || descriptions.en;
  const currentDev = developerSection[descLang] || developerSection.en;
  const currentTech = techSection[descLang] || techSection.en;
  const currentLicense = licenseSection[descLang] || licenseSection.en;
  const currentFooter = footerLabels[descLang] || footerLabels.en;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-xs no-print overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 15 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.94, opacity: 0, y: 15 }}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "bg-[#FAF9F6] border-4 border-black p-4 sm:p-6 rounded-[2rem] shadow-[10px_10px_0px_0px_rgba(0,0,0,1)] max-w-3xl w-full text-black relative space-y-4 max-h-[92vh] flex flex-col overflow-hidden",
          isRTL ? "text-right" : "text-left"
        )}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b-3 border-black pb-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-black text-accent p-2 rounded-xl border border-black shrink-0 shadow-xs">
              <Sparkles size={22} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-black uppercase italic tracking-tight text-black leading-none">
                  ComicsKido AIStudio
                </h2>
                <span className="bg-black text-accent font-black text-[10px] font-mono px-2.5 py-0.5 rounded-full border border-black shadow-2xs">
                  {versionNumber} • Build {buildNumber}
                </span>
              </div>
              <p className="text-xs font-bold text-black/60 truncate mt-0.5">
                {currentDesc.tagline}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={cn(
              "w-8 h-8 rounded-full bg-black text-white hover:bg-neutral-800 font-black text-sm flex items-center justify-center cursor-pointer shrink-0 transition-transform active:scale-95",
              isRTL ? "mr-2" : "ml-2"
            )}
            title={currentFooter.close}
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 sm:gap-1.5 border-b-2 border-black/15 pb-2 overflow-x-auto scrollbar-hide shrink-0">
          {[
            { key: 'description', icon: <BookOpen size={13} />, label: { en: "App Description", he: "תיאור האפליקציה", fr: "Description", es: "Descripción", de: "Beschreibung" } },
            { key: 'developer', icon: <Code2 size={13} />, label: { en: "Developer & Contact", he: "מפתח וקשר", fr: "Développeur", es: "Desarrollador", de: "Entwickler" } },
            { key: 'tech', icon: <Cpu size={13} />, label: { en: "Tech Stack", he: "טכנולוגיות", fr: "Technologies", es: "Tecnologías", de: "Technologie" } },
            { key: 'license', icon: <ShieldCheck size={13} />, label: { en: "License (Apache 2.0)", he: "רישיון (Apache 2.0)", fr: "Licence", es: "Licencia", de: "Lizenz" } }
          ].map(tab => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as TabKey)}
              className={cn(
                "px-3 py-1.5 rounded-xl font-black text-xs uppercase transition-all flex items-center gap-1.5 shrink-0 cursor-pointer",
                activeTab === tab.key
                  ? "bg-black text-accent shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] scale-[1.02]"
                  : "bg-white border-2 border-black/20 text-black/70 hover:border-black hover:text-black"
              )}
            >
              {tab.icon}
              <span>{(tab.label as any)[descLang] || tab.label.en}</span>
            </button>
          ))}
        </div>

        {/* Scrollable Tab Content */}
        <div className="overflow-y-auto pr-1 flex-1 space-y-4 text-xs sm:text-sm">
          {/* TAB 1: FULL APP DESCRIPTION */}
          {activeTab === 'description' && (
            <div className="space-y-4">
              {/* Tagline Box */}
              <div className="bg-amber-100/70 border-2 border-black rounded-xl p-3 shadow-2xs">
                <p className="font-extrabold text-xs sm:text-sm text-amber-950 leading-relaxed">
                  ✨ {currentDesc.tagline}
                </p>
                <div className="mt-2 pt-2 border-t border-black/10 flex items-center gap-2 text-[11px] font-black uppercase text-black/70 flex-wrap">
                  <span className="bg-black text-white px-1.5 py-0.5 rounded text-[9px] shrink-0">{currentDesc.flowTitle}:</span>
                  <span className="font-mono text-[10px] break-words">{currentDesc.flow}</span>
                </div>
              </div>

              {/* 6 Core Feature Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {currentDesc.features.map((feat, i) => (
                  <div 
                    key={i} 
                    className="bg-white border-2 border-black rounded-xl p-3 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] space-y-1.5 flex flex-col justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xl shrink-0">{feat.icon}</span>
                      <h4 className="font-black uppercase italic text-xs sm:text-sm text-black leading-tight">
                        {feat.title}
                      </h4>
                    </div>
                    <p className="text-[11px] sm:text-xs font-medium text-black/80 leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                ))}
              </div>

              {/* Bottom Mission Summary */}
              <div className="bg-emerald-50 border-2 border-black rounded-xl p-3 text-center shadow-2xs">
                <p className="font-bold text-xs text-emerald-950 italic">
                  "{currentDesc.summary}"
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: DEVELOPER & TEAM */}
          {activeTab === 'developer' && (
            <div className="space-y-4">
              <div className="bg-white border-3 border-black rounded-2xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-black text-accent flex items-center justify-center font-black text-2xl border-2 border-black shadow-xs shrink-0">
                    <Sparkles size={26} />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-black uppercase italic leading-tight text-black">
                      {currentDev.title}
                    </h3>
                    <p className="text-xs font-bold text-black/60">
                      {currentDev.role}
                    </p>
                    <span className="inline-block mt-1 bg-emerald-100 text-emerald-800 border border-emerald-400 font-mono text-[9px] font-black px-2 py-0.5 rounded-full">
                      {currentDev.status}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t-2 border-black/10 text-xs font-bold">
                  <a 
                    href="mailto:morelogix1@gmail.com" 
                    className="flex items-center gap-2 p-2.5 bg-neutral-50 hover:bg-amber-100 border-2 border-black rounded-xl transition-colors cursor-pointer group max-w-sm"
                  >
                    <Mail size={16} className="text-red-600 group-hover:scale-110 transition-transform shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] uppercase text-black/50 font-black">{currentDev.emailLabel}</div>
                      <div className="font-mono text-black text-xs" dir="ltr">morelogix1@gmail.com</div>
                    </div>
                  </a>
                </div>
              </div>

              {/* Environment Information */}
              <div className="bg-white border-2 border-black rounded-2xl p-3 sm:p-4 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] space-y-2">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-xs">
                  <div className="bg-neutral-100 p-2 rounded-xl border border-black/20">
                    <span className="text-[9px] uppercase font-black text-black/50 block">{currentDev.runtimeLabel}</span>
                    <span className="font-black text-black">{currentDev.runtimeVal}</span>
                  </div>
                  <div className="bg-neutral-100 p-2 rounded-xl border border-black/20">
                    <span className="text-[9px] uppercase font-black text-black/50 block">{currentDev.platformLabel}</span>
                    <span className="font-black text-black">Google AI Studio</span>
                  </div>
                  <div className="bg-neutral-100 p-2 rounded-xl border border-black/20 col-span-2 sm:col-span-1">
                    <span className="text-[9px] uppercase font-black text-black/50 block">{currentDev.licenseLabel}</span>
                    <span className="font-black text-emerald-700">{currentDev.licenseVal}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TECH STACK */}
          {activeTab === 'tech' && (
            <div className="space-y-3 font-mono text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {/* Frontend */}
                <div className="bg-white border-2 border-black rounded-xl p-3 shadow-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-black uppercase text-xs text-purple-700">
                    <Layers size={14} className="shrink-0" />
                    <span>{currentTech.frontendTitle}</span>
                  </div>
                  <ul className="space-y-1 text-black/80 font-medium list-none p-0 m-0">
                    {currentTech.items.frontend.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">• {item}</li>
                    ))}
                  </ul>
                </div>

                {/* Backend Server */}
                <div className="bg-white border-2 border-black rounded-xl p-3 shadow-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-black uppercase text-xs text-emerald-700">
                    <Cpu size={14} className="shrink-0" />
                    <span>{currentTech.backendTitle}</span>
                  </div>
                  <ul className="space-y-1 text-black/80 font-medium list-none p-0 m-0">
                    {currentTech.items.backend.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">• {item}</li>
                    ))}
                  </ul>
                </div>

                {/* AI Models */}
                <div className="bg-white border-2 border-black rounded-xl p-3 shadow-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-black uppercase text-xs text-amber-700">
                    <Sparkles size={14} className="shrink-0" />
                    <span>{currentTech.aiTitle}</span>
                  </div>
                  <ul className="space-y-1 text-black/80 font-medium list-none p-0 m-0">
                    {currentTech.items.ai.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">• {item}</li>
                    ))}
                  </ul>
                </div>

                {/* Storage & Export */}
                <div className="bg-white border-2 border-black rounded-xl p-3 shadow-xs space-y-1.5">
                  <div className="flex items-center gap-2 font-black uppercase text-xs text-blue-700">
                    <Database size={14} className="shrink-0" />
                    <span>{currentTech.storageTitle}</span>
                  </div>
                  <ul className="space-y-1 text-black/80 font-medium list-none p-0 m-0">
                    {currentTech.items.storage.map((item, idx) => (
                      <li key={idx} className="leading-relaxed">• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: LICENSE */}
          {activeTab === 'license' && (
            <div className="space-y-3">
              <div className="bg-white border-3 border-black rounded-2xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={20} className="text-emerald-600 shrink-0" />
                    <h3 className="font-black uppercase italic text-sm text-black">
                      {currentLicense.title}
                    </h3>
                  </div>
                  <span className="font-mono text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded border border-emerald-400">
                    {currentLicense.badge}
                  </span>
                </div>

                <p className="text-xs text-black/75 leading-relaxed font-sans">
                  {currentLicense.copyright}
                </p>

                <p className="text-xs text-black/75 leading-relaxed font-sans">
                  {currentLicense.notice}
                </p>

                <div className="bg-neutral-100 border-2 border-black/20 rounded-xl p-3 font-mono text-[10.5px] leading-relaxed text-black/80 max-h-44 overflow-y-auto text-left" dir="ltr">
                  Licensed under the Apache License, Version 2.0 (the "License");
                  you may not use this file except in compliance with the License.
                  You may obtain a copy of the License at
                  <br /><br />
                  <a 
                    href="http://www.apache.org/licenses/LICENSE-2.0" 
                    target="_blank" 
                    rel="noreferrer" 
                    className="text-blue-700 underline font-bold"
                  >
                    http://www.apache.org/licenses/LICENSE-2.0
                  </a>
                  <br /><br />
                  Unless required by applicable law or agreed to in writing, software
                  distributed under the License is distributed on an "AS IS" BASIS,
                  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
                  See the License for the specific language governing permissions and
                  limitations under the License.
                </div>

                <div className="text-[11px] text-black/70 font-medium">
                  {currentLicense.summary}
                </div>

                <div className="bg-emerald-50 border-2 border-emerald-700/30 rounded-xl p-3 space-y-2">
                  <div className="flex items-center gap-2 font-black uppercase text-xs text-emerald-900">
                    <FileText size={14} className="shrink-0" />
                    <span>{currentLicense.docsTitle}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] font-bold">
                    <a href="/legal/legal.html" target="_blank" rel="noopener noreferrer" className="text-blue-800 underline hover:text-blue-950">
                      {currentLicense.hub}
                    </a>
                    <a href="/legal/terms.html" target="_blank" rel="noopener noreferrer" className="text-blue-800 underline hover:text-blue-950">
                      {currentLicense.terms}
                    </a>
                    <a href="/legal/privacy.html" target="_blank" rel="noopener noreferrer" className="text-blue-800 underline hover:text-blue-950">
                      {currentLicense.privacy}
                    </a>
                    <a href="/legal/licenses.html" target="_blank" rel="noopener noreferrer" className="text-blue-800 underline hover:text-blue-950">
                      {currentLicense.licenses}
                    </a>
                    <a href="/legal/licensing.html" target="_blank" rel="noopener noreferrer" className="text-blue-800 underline hover:text-blue-950">
                      {currentLicense.licensing}
                    </a>
                    <a href="/legal/legal-notices.html" target="_blank" rel="noopener noreferrer" className="text-blue-800 underline hover:text-blue-950">
                      {currentLicense.notices}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="pt-2 border-t-2 border-black/15 flex items-center justify-between text-[11px] font-black uppercase text-black/60 shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span>ComicsKido AIStudio</span>
            <span>•</span>
            <a 
              href="/legal/legal.html" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-blue-700 underline font-bold hover:text-blue-900 transition-colors"
            >
              {currentLicense.hub}
            </a>
            <span>•</span>
            <a 
              href="/legal/privacy.html" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-blue-700 underline font-bold hover:text-blue-900 transition-colors"
            >
              {currentLicense.privacy}
            </a>
            <span>•</span>
            <span>{currentFooter.slogan}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-black text-accent rounded-full font-black text-xs uppercase hover:scale-105 active:scale-95 transition-transform cursor-pointer shadow-xs border border-black shrink-0"
          >
            {currentFooter.close}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
