const READY = 'Çevrimdışı hazır';
const PREFIX = 'ulugbey-release-';

interface OfflineManifest {
  release: string;
  files: Record<string, string>;
}

function setStatus(text: string, ready: boolean): void {
  const status = document.getElementById('status-offline');
  const bar = document.getElementById('offline-bar');
  if (status != null) status.textContent = text;
  if (bar instanceof HTMLProgressElement) {
    bar.hidden = ready;
  }
}

async function readManifest(): Promise<OfflineManifest | null> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}offline-manifest.json`, {
      cache: 'no-store',
    });
    if (!response.ok) return null;
    return (await response.json()) as OfflineManifest;
  } catch {
    return null;
  }
}

async function cacheProgress(manifest: OfflineManifest): Promise<{
  cached: number;
  total: number;
  complete: boolean;
}> {
  const total = Object.keys(manifest.files).length;
  if (!('caches' in window) || total === 0) {
    return { cached: 0, total, complete: false };
  }
  const cache = await caches.open(`${PREFIX}${manifest.release}`);
  let cached = 0;
  for (const [path, hash] of Object.entries(manifest.files)) {
    const url = new URL(path, window.location.href).href;
    const held = await cache.match(url);
    if (held?.headers.get('x-content-sha256') === hash) cached += 1;
  }
  return { cached, total, complete: cached === total };
}

export function bindOfflineProgress(): void {
  if (!import.meta.env.PROD) {
    setStatus('Geliştirme oturumu: çevrimdışı paket üretim derlemesinde doğrulanır.', false);
    return;
  }
  const tick = async (): Promise<void> => {
    const manifest = await readManifest();
    if (manifest == null) {
      setStatus('Çevrimdışı liste henüz yok. İlk indirme tamamlanmadan hazır denmez.', false);
      return;
    }
    const progress = await cacheProgress(manifest);
    const bar = document.getElementById('offline-bar');
    if (bar instanceof HTMLProgressElement) {
      bar.max = Math.max(1, progress.total);
      bar.value = progress.cached;
    }
    if (progress.complete) {
      setStatus(READY, true);
      if ('storage' in navigator) {
        void navigator.storage.persist();
      }
      return;
    }
    setStatus(
      `Çevrimdışı indirme: ${progress.cached}/${progress.total} dosya. Tümü yazılmadan hazır denmez.`,
      false,
    );
    window.setTimeout(() => {
      void tick();
    }, 800);
  };
  void tick();
}
