/** Loads the installed heritage-education package. Numeric star fields stay unbound until the science engine fills them. */
export interface HeritageStarCard {
  hip: number;
  name: string;
  bayer: string;
  constellation: string;
  traditionalName: string | null;
  traditionalNameNote: string | null;
  description: string;
  narration: string;
  audio: string;
  sources: string[];
  dynamicFields: string[];
  durationSeconds: number;
}

export interface HeritageTourSection {
  id: string;
  seconds: number;
  text: string;
  title: string;
  action: string;
  audio: string;
  durationSeconds: number;
}

export interface HeritageInstrument {
  id: string;
  text: string;
  title: string;
  audio: string;
  note: string;
  durationSeconds: number;
}

export interface HeritageExperiment {
  id: string;
  title: string;
  instrument: string;
  instructions: string[];
  quantity: string;
  unit: string;
  comparison: string;
}

export interface HeritageQuizItem {
  id: string;
  question: string;
  choices: string[];
  answer: number;
  explanation: string;
}

export interface HeritageSitePreset {
  id: string;
  label: string;
  latitudeDeg: number;
  longitudeDeg: number;
  elevationM: number;
  elevationNote?: string;
  sourceId?: string;
}

export interface HeritageContent {
  schemaVersion: number;
  locale: string;
  baseCommit: string;
  starCards: HeritageStarCard[];
  tour: HeritageTourSection[];
  instruments: HeritageInstrument[];
  experiments: HeritageExperiment[];
  quiz: HeritageQuizItem[];
  sitePresets: HeritageSitePreset[];
  ambience: {
    audio: string;
    loop: boolean;
    defaultVolume: number;
    duckVolume: number;
    durationSeconds: number;
  };
}

export function asciiTr(value: string): string {
  return value
    .replaceAll('ç', 'c')
    .replaceAll('Ç', 'C')
    .replaceAll('ğ', 'g')
    .replaceAll('Ğ', 'G')
    .replaceAll('ı', 'i')
    .replaceAll('İ', 'I')
    .replaceAll('ö', 'o')
    .replaceAll('Ö', 'O')
    .replaceAll('ş', 's')
    .replaceAll('Ş', 'S')
    .replaceAll('ü', 'u')
    .replaceAll('Ü', 'U')
    .replaceAll('â', 'a')
    .replaceAll('Â', 'A')
    .replaceAll('î', 'i')
    .replaceAll('Î', 'I')
    .replaceAll('û', 'u')
    .replaceAll('Û', 'U')
    .replaceAll('’', "'")
    .replaceAll('‘', "'")
    .replaceAll('“', '"')
    .replaceAll('”', '"')
    .replaceAll('—', '-')
    .replaceAll('–', '-');
}

export async function loadHeritageContent(): Promise<HeritageContent> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/heritage-education/content.tr.json`);
  if (!res.ok) throw new Error('Egitim icerigi yuklenmedi.');
  const data = (await res.json()) as HeritageContent;
  if (
    data.starCards.length !== 7 ||
    data.tour.length !== 4 ||
    data.instruments.length !== 4 ||
    data.experiments.length !== 4 ||
    data.quiz.length !== 8
  ) {
    throw new Error('Egitim paketi kart, tur, deney veya quiz sayisi gecersiz.');
  }
  return data;
}

export function starCardByHip(
  content: HeritageContent,
  hip: number | null,
): HeritageStarCard | undefined {
  if (hip == null) return undefined;
  return content.starCards.find((card) => card.hip === hip);
}
