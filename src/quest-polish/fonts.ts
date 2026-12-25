let ready: Promise<void> | null = null;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function loadRegisteredUiKitFaces(): Promise<void> {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const faces = [...document.fonts].filter(
      (face) => face.family === 'Noto Sans' || face.family === 'Noto Serif',
    );
    if (faces.length > 0) {
      await Promise.all(faces.map((face) => face.load()));
      return;
    }
    await delay(50);
  }
}

export function ensureTurkishFonts(): Promise<void> {
  if (ready != null) return ready;
  const base = import.meta.env.BASE_URL;
  const faces = [
    new FontFace('Noto Sans', `url(${base}fonts/NotoSans-Regular.ttf)`, { weight: '400' }),
    new FontFace('Noto Sans', `url(${base}fonts/NotoSans-Bold.ttf)`, { weight: '700' }),
    new FontFace('Noto Serif', `url(${base}fonts/NotoSerif-Bold.ttf)`, { weight: '700' }),
  ];
  ready = Promise.all(faces.map((face) => face.load()))
    .then(async (loaded) => {
      for (const face of loaded) document.fonts.add(face);
      await loadRegisteredUiKitFaces();
    })
    .catch(() => undefined);
  return ready;
}
