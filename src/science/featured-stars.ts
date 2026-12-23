/** Featured educational stars. Catalog values come from HYG 4.4 and Verbunt & van Gent 2012. */

export interface FeaturedStar {
  name: string;
  hip: number;
  zijU: number;
  constellationTr: string;
  historicalNote: string;
}

export const FEATURED_STARS: readonly FeaturedStar[] = [
  {
    name: 'Vega',
    hip: 91262,
    zijU: 148,
    constellationTr: 'Lir / Calgi',
    historicalNote:
      'Orijinal egitim uygulamasi Vega yildizini isaretli karsilastirma yildizlarindan biri olarak kullanir. Knobel baskisinda Vega enlemi yildizlidir; Ptolemaios aktarimi olabilir. Bu not katalog kimligini degistirmez.',
  },
  {
    name: 'Deneb',
    hip: 102098,
    zijU: 162,
    constellationTr: 'Kugu',
    historicalNote:
      'Yaz ucgeninin bir kosesi. Tarihi Zic satiri HIP eslesmesi ile Verbunt ve van Gent 2012 kaynagindan alinir.',
  },
  {
    name: 'Arcturus',
    hip: 69673,
    zijU: 110,
    constellationTr: 'Coban',
    historicalNote:
      'Buyuk oz hareketi vardir. 1437 ile gunumuz arasindaki gokyuzu farki olcum hatasi degildir.',
  },
  {
    name: 'Rasalhague',
    hip: 86032,
    zijU: 232,
    constellationTr: 'Yilanci',
    historicalNote:
      'Yilanci takimyildizinin basi. Karsilastirma, yayimlanmis Zic ekliptik koordinatlari ile hesaplanan 1437 yonunu ayirir.',
  },
  {
    name: 'Antares',
    hip: 80763,
    zijU: 550,
    constellationTr: 'Akrep',
    historicalNote:
      'Akrep takimyildizinin parlak kirmizi yildizi. Katalog rengi HYG B-V degerinden uretilir.',
  },
  {
    name: 'Spica',
    hip: 65474,
    zijU: 507,
    constellationTr: 'Basak',
    historicalNote:
      '1437 Temmuz aksami ufka yakindir. Ufuk alti konumlar olcum icin kullanilamaz olarak isaretlenir.',
  },
  {
    name: 'Polaris',
    hip: 11767,
    zijU: 1,
    constellationTr: 'Kucuk Ayi',
    historicalNote:
      'Kuzey isaretidir. 1437 yilinda gok kutbunda degildir; kutup uzakligi yaklasik 3,8 derecedir. Zic U1 satiri HIP 11767 ile eslesir.',
  },
];

export function featuredByHip(hip: number | null): FeaturedStar | undefined {
  if (hip == null) {
    return undefined;
  }
  return FEATURED_STARS.find((star) => star.hip === hip);
}

export function featuredIndex(name: string): number {
  return FEATURED_STARS.findIndex((star) => star.name === name);
}
