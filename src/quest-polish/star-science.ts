import {
  compareStar,
  horizontalSeparationDeg,
  type Epoch,
} from '../science/epoch-comparison.js';
import { historicalCataloguePosition, type ZijRow } from '../science/zij-comparison.js';
import type { CatalogStar } from '../science/m1-sky.js';
import { FEATURED_STARS } from '../science/featured-stars.js';
import { formatHorizontal, type Horizontal } from './quest-polish.js';
import type { HeritageStarCard } from '../heritage-education/content.js';

export interface StarPanelModel {
  hygId: number;
  hip: number | null;
  name: string;
  traditionalName: string;
  constellation: string;
  magnitude: string;
  headerDate: string;
  computed1437: string;
  zijCatalog: string;
  computedToday: string;
  residual: string;
  epochDelta: string;
  description: string;
  audioPath: string | null;
  belowHorizon: boolean;
}

export function headerDateLine(epochLabel: string, hourOffset: number, mode: string): string {
  if (mode === 'historical' && Math.abs(hourOffset) < 1e-6) {
    return 'Semerkant · 5 Temmuz 1437 · Yerel saat 22:00';
  }
  const hours = 22 + hourOffset;
  const wrapped = ((hours % 24) + 24) % 24;
  const hh = Math.floor(wrapped);
  const mm = Math.round((wrapped - hh) * 60);
  const clock = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  if (mode === 'today') {
    return `Semerkant · ${epochLabel} · Yerel saat ${clock}`;
  }
  return `Semerkant · 5 Temmuz 1437 · Yerel saat ${clock}`;
}

function horiz(azDeg: number, altDeg: number): Horizontal {
  return { azDeg, altDeg };
}

export function buildStarPanelModel(args: {
  star: CatalogStar;
  zij: ZijRow | undefined;
  card: HeritageStarCard | undefined;
  modernEpoch: ReturnType<typeof compareStar>['modernEpoch'];
  historicalEpoch: Epoch;
  headerDate: string;
}): StarPanelModel {
  const comparison = compareStar(args.star, args.modernEpoch, args.historicalEpoch);
  const featured = FEATURED_STARS.find((item) => item.hip === args.star.hip);
  const name = args.card?.name ?? args.star.proper ?? args.star.bayer ?? `HYG ${args.star.id}`;
  const traditional =
    args.card?.traditionalName ??
    (args.star.bayer != null ? args.star.bayer : 'Geleneksel ad yok');
  const constellation =
    args.card?.constellation ?? featured?.constellationTr ?? 'Takımyıldız kaydı yok';
  let zijText = 'Doğrulanmış kayıt yok';
  let residual = 'Doğrulanmış kayıt yok';
  if (args.zij != null) {
    const catalogPos = historicalCataloguePosition(
      args.zij,
      args.star,
      args.historicalEpoch,
    );
    zijText = formatHorizontal(horiz(catalogPos.azDeg, catalogPos.altDeg));
    const residualDeg = horizontalSeparationDeg(catalogPos, comparison.historical);
    residual = `${(residualDeg * 60).toFixed(1)} yay-dakika (küresel)`;
  }
  return {
    hygId: args.star.id,
    hip: args.star.hip,
    name,
    traditionalName: traditional,
    constellation,
    magnitude: `Kadir ${args.star.mag.toFixed(2)}`,
    headerDate: args.headerDate,
    computed1437: formatHorizontal(horiz(comparison.historical.azDeg, comparison.historical.altDeg)),
    zijCatalog: zijText,
    computedToday: formatHorizontal(horiz(comparison.modern.azDeg, comparison.modern.altDeg)),
    residual,
    epochDelta: `${comparison.separationDeg.toFixed(3)}° (küresel 1437 − günümüz)`,
    description:
      args.card?.description ??
      featured?.historicalNote ??
      'Bu yıldız için paket anlatımı yok. Sayısal değerler bilim motorundan gelir.',
    audioPath: args.card?.audio ?? null,
    belowHorizon: comparison.historical.altDeg < 0,
  };
}
