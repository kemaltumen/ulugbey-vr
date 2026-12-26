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
    constellationTr: 'Lir / Çalgı',
    historicalNote:
      'Orijinal eğitim uygulaması Vega yıldızını işaretli karşılaştırma yıldızlarından biri olarak kullanır. Knobel baskısında Vega enlemi yıldızlıdır; Ptolemaios aktarımı olabilir. Bu not katalog kimliğini değiştirmez.',
  },
  {
    name: 'Deneb',
    hip: 102098,
    zijU: 162,
    constellationTr: 'Kuğu',
    historicalNote:
      'Yaz Üçgeni’nin bir köşesi. Tarihî Zîc satırı HIP eşleşmesi ile Verbunt ve van Gent 2012 kaynağından alınır.',
  },
  {
    name: 'Arcturus',
    hip: 69673,
    zijU: 110,
    constellationTr: 'Çoban',
    historicalNote:
      'Büyük öz hareketi vardır. 1437 ile günümüz arasındaki gökyüzü farkı ölçüm hatası değildir.',
  },
  {
    name: 'Rasalhague',
    hip: 86032,
    zijU: 232,
    constellationTr: 'Yılancı',
    historicalNote:
      'Yılancı takımyıldızının başı. Karşılaştırma, yayımlanmış Zîc ekliptik koordinatları ile hesaplanan 1437 yönünü ayırır.',
  },
  {
    name: 'Antares',
    hip: 80763,
    zijU: 550,
    constellationTr: 'Akrep',
    historicalNote:
      'Akrep takımyıldızının parlak kırmızı yıldızı. Katalog rengi HYG B-V değerinden üretilir.',
  },
  {
    name: 'Spica',
    hip: 65474,
    zijU: 507,
    constellationTr: 'Başak',
    historicalNote:
      '1437 Temmuz akşamı ufka yakındır. Ufuk altı konumlar ölçüm için kullanılamaz olarak işaretlenir.',
  },
  {
    name: 'Polaris',
    hip: 11767,
    zijU: 1,
    constellationTr: 'Küçük Ayı',
    historicalNote:
      'Kuzey işaretidir. 1437 yılında gök kutbunda değildir; kutup uzaklığı yaklaşık 3,8 derecedir. Zîc U1 satırı HIP 11767 ile eşleşir.',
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
