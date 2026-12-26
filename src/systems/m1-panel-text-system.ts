import {
  CanvasTexture,
  InputComponent,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Vector3,
  createSystem,
  type Object3D,
  type UIKitMLAsset,
} from '@iwsdk/core';
import { ensureTurkishFonts } from '../quest-polish/fonts.js';
import { readAimRay } from '../quest-polish/xr-ray.js';
import { M1ExperienceState } from '../components/m1-state.js';
import { M1UiSystem } from './m1-ui-system.js';

type UiElement = {
  displayed?: boolean;
  visible?: boolean;
  text?: unknown;
  size?: unknown;
  relativeCenter?: unknown;
  parent?: unknown;
  properties?: { text?: unknown; visibility?: unknown; display?: unknown };
  inputProperties?: { text?: unknown; display?: unknown };
};

type Overlay = {
  canvas: HTMLCanvasElement;
  texture: CanvasTexture;
  mesh: Mesh;
  lastKey: string;
  widthM: number;
  heightM: number;
  hoverId: string;
  pressId: string;
};

const OBSERVE_IDS = [
  'MenuTitle',
  'EpochLabel',
  'Btn_MenuBack',
  'Btn_MenuClose',
  'ModeLabel',
  'Nav_sky',
  'Nav_stars',
  'Nav_research',
  'Nav_tour',
  'Nav_places',
  'Nav_settings',
  'Nav_epoch',
  'Nav_layers',
  'Nav_clock',
  'Nav_appearance',
  'Nav_precession',
  'Btn_SkyOnly',
  'Btn_Historical',
  'Btn_Today',
  'Btn_Compare',
  'Btn_Seasonal',
  'Btn_Sidereal',
  'Btn_LayerZij',
  'Btn_LayerHist',
  'Btn_LayerModern',
  'Btn_Grid',
  'Btn_Constellations',
  'Btn_TimeBack',
  'Btn_TimeFwd',
  'Btn_TimePlay',
  'Btn_TimeFast',
  'Btn_MilkyWay',
  'Btn_Atmosphere',
  'Btn_Light',
  'SkyHint',
  'Btn_Precess',
  'Btn_Magnify',
  'StarTitle',
  'Btn_PrevStar',
  'Btn_NextStar',
  'Btn_SearchStar',
  'Btn_PlayStar',
  'Nav_starDetails',
  'Nav_zij',
  'Nav_starObservation',
  'Nav_starScience',
  'Nav_starSources',
  'StarInfo',
  'ZijInfo',
  'SourceInfo',
  'Btn_Sources',
  'Btn_Zij',
  'Nav_starSourcesFromZij',
  'Btn_ModeResearch',
  'Nav_instruments',
  'Nav_experiments',
  'Nav_measurements',
  'Nav_quiz',
  'Btn_PlayInstrument',
  'Btn_ResetAstrolabe',
  'Nav_meridian',
  'MeridianInfo',
  'Btn_CartDown',
  'Btn_CartUp',
  'Btn_Transit',
  'Btn_Experiment',
  'Nav_measurementsFromExp',
  'LabInfo',
  'Btn_MeasureAlt',
  'Btn_MeasureSep',
  'Btn_RevealCalc',
  'Btn_ExportCsv',
  'QuizInfo',
  'Btn_QuizA',
  'Btn_QuizB',
  'Btn_QuizC',
  'Btn_QuizNext',
  'TourTitle',
  'TourInfo',
  'Btn_ModeTour',
  'Btn_TourPrev',
  'Btn_TourNext',
  'Btn_TourStop',
  'Btn_TourClose',
  'Btn_Observe',
  'Btn_West',
  'Btn_Table',
  'Btn_Entrance',
  'Btn_Meridian',
  'Nav_city',
  'CityHint',
  'Btn_CityWalk',
  'Btn_CityMarket',
  'Btn_CityNorth',
  'Btn_ReturnObservatory',
  'Btn_ResetView',
  'Btn_ModeFree',
  'Btn_HideMenus',
  'Nav_audio',
  'Nav_comfort',
  'Btn_Audio',
  'Btn_PauseAudio',
  'Btn_Volume',
  'Btn_Ambience',
  'Btn_SitStand',
  'Btn_SpeedPrecise',
  'Btn_SpeedMedium',
  'Btn_SpeedNormal',
  'Btn_Fps',
  'Btn_RecenterPanel',
] as const;

const LAUNCH_IDS = ['LaunchEyebrow', 'LaunchTitle', 'LaunchBody', 'Btn_ShowMenus'] as const;

function unwrap(value: unknown): unknown {
  if (value == null || typeof value !== 'object') return value;
  const signal = value as { peek?: () => unknown; value?: unknown };
  if (typeof signal.peek === 'function') return signal.peek();
  if ('value' in signal) return signal.value;
  return value;
}

function readPair(value: unknown): [number, number] | null {
  const raw = unwrap(value);
  if (raw == null) return null;
  if (Array.isArray(raw) || (typeof raw === 'object' && '0' in raw)) {
    const list = raw as ArrayLike<number>;
    const x = Number(list[0]);
    const y = Number(list[1]);
    if (Number.isFinite(x) && Number.isFinite(y)) return [x, y];
  }
  if (typeof raw === 'object') {
    const pair = raw as { x?: unknown; y?: unknown };
    const x = Number(pair.x);
    const y = Number(pair.y);
    if (Number.isFinite(x) && Number.isFinite(y)) return [x, y];
  }
  return null;
}

function asText(value: unknown): string {
  const raw = unwrap(value);
  return typeof raw === 'string' ? raw : '';
}

function elementText(element: UiElement): string {
  const fromProps = asText(element.properties?.text);
  if (fromProps.length > 0) return fromProps;
  const fromInput = asText(element.inputProperties?.text);
  if (fromInput.length > 0) return fromInput;
  return asText(element.text);
}

function collectText(element: UiElement): string {
  const own = elementText(element);
  if (own.length > 0) return own;
  const node = element as UiElement & { children?: UiElement[]; traverse?: (cb: (child: UiElement) => void) => void };
  if (typeof node.traverse === 'function') {
    let found = '';
    node.traverse((child) => {
      if (found.length > 0 || child === element) return;
      found = elementText(child);
    });
    if (found.length > 0) return found;
  }
  return '';
}

function panelCenter(element: UiElement): [number, number] | null {
  let x = 0;
  let y = 0;
  let found = false;
  let node: (UiElement & { parent?: unknown }) | null = element;
  for (let hop = 0; node != null && hop < 16; hop += 1) {
    const center = readPair(node.relativeCenter);
    if (center != null) {
      x += center[0];
      y += center[1];
      found = true;
    }
    node = (node.parent as typeof node | undefined) ?? null;
  }
  return found ? [x, y] : null;
}

function isShown(element: UiElement): boolean {
  let node: (UiElement & { parent?: unknown }) | null = element;
  while (node != null) {
    const display = asText(node.properties?.display) || asText(node.inputProperties?.display);
    if (display === 'none') return false;
    node = (node.parent as typeof node | undefined) ?? null;
  }
  return true;
}

function asUiKit(root: Object3D): UIKitMLAsset | null {
  const candidate = root as Object3D & Partial<UIKitMLAsset>;
  return typeof candidate.getElementById === 'function' ? (candidate as UIKitMLAsset) : null;
}

export class M1PanelTextSystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  private readonly overlays = new Map<string, Overlay>();
  private readonly worldPos = new Vector3();
  private readonly rayOrigin = new Vector3();
  private readonly rayDir = new Vector3();
  private readonly hitLocal = new Vector3();
  private readonly panelNormal = new Vector3();
  private readonly panelDelta = new Vector3();
  private fontsReady = false;
  private lastLeftTrigger = false;
  private lastRightTrigger = false;

  public override init(): void {
    void ensureTurkishFonts().then(() => {
      this.fontsReady = true;
      for (const overlay of this.overlays.values()) overlay.lastKey = '';
    });
  }

  public override update(): void {
    this.forwardClick();
    this.sync('ObservePanel', OBSERVE_IDS, 78, 40);
  }

  private sync(
    id: string,
    ids: readonly string[],
    fallbackW: number,
    fallbackH: number,
  ): void {
    const root = this.world.getSceneObject(id);
    if (root == null) return;
    let overlay = this.overlays.get(id);
    if (overlay == null) {
      overlay = this.createOverlay(id, fallbackW, fallbackH);
      this.overlays.set(id, overlay);
    }
    const entity = this.world.getSceneEntity(id);
    const visible =
      entity != null
        ? entity.object3D?.visible !== false
        : root.visible;
    overlay.mesh.visible = visible;
    if (!visible) return;
    this.hideUiKitVisuals(root, overlay.mesh);
    this.place(root, overlay, fallbackW, fallbackH);
    this.draw(root, ids, overlay, fallbackW, fallbackH);
  }

  private hideUiKitVisuals(root: Object3D, overlay: Mesh): void {
    root.traverse((child) => {
      if (child === overlay) return;
      const mesh = child as Object3D & {
        isMesh?: boolean;
        raycast?: (...args: never[]) => void;
        material?:
          | { opacity?: number; transparent?: boolean; depthWrite?: boolean }
          | Array<{ opacity?: number; transparent?: boolean; depthWrite?: boolean }>;
      };
      if (mesh.isMesh !== true || mesh.material == null) return;
      Reflect.deleteProperty(mesh, 'raycast');
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        material.transparent = true;
        material.opacity = 0;
        material.depthWrite = false;
      }
    });
  }

  private triggerEdge(hand: 'left' | 'right'): boolean {
    const pad = this.input.xr.gamepads[hand];
    const pressed =
      pad?.getSelectStart() === true ||
      pad?.getButtonDown(InputComponent.Trigger) === true ||
      pad?.getButtonPressed(InputComponent.Trigger) === true;
    const last = hand === 'left' ? this.lastLeftTrigger : this.lastRightTrigger;
    if (hand === 'left') this.lastLeftTrigger = pressed;
    else this.lastRightTrigger = pressed;
    return pressed && !last;
  }

  private held(hand: 'left' | 'right'): boolean {
    const pad = this.input.xr.gamepads[hand];
    return (
      pad?.getButtonPressed(InputComponent.Trigger) === true ||
      pad?.getSelectStart() === true
    );
  }

  private forwardClick(): void {
    const startedLeft = this.triggerEdge('left');
    const startedRight = this.triggerEdge('right');
    for (const id of ['ObservePanel', 'LaunchPanel'] as const) {
      const overlay = this.overlays.get(id);
      const root = this.world.getSceneObject(id);
      if (overlay == null || root == null || !overlay.mesh.visible) continue;
      const ids = id === 'ObservePanel' ? OBSERVE_IDS : LAUNCH_IDS;
      const fallbackW = id === 'ObservePanel' ? 78 : 92;
      const fallbackH = id === 'ObservePanel' ? 40 : 28;
      overlay.hoverId = '';
      overlay.pressId = '';
      for (const hand of ['left', 'right'] as const) {
        readAimRay(this.world, this.rayOrigin, this.rayDir, hand);
        if (!this.hitOverlay(overlay)) continue;
        const hitId = this.buttonAt(id, root, ids, fallbackW, fallbackH) ?? '';
        overlay.hoverId = hitId;
        if (this.held(hand) && hitId.length > 0) overlay.pressId = hitId;
        const started = hand === 'left' ? startedLeft : startedRight;
        if (!started || hitId.length === 0) continue;
        if (this.world.getSystem(M1UiSystem)?.activate(hitId) === true) return;
        const asset = asUiKit(root);
        const element = asset?.getElementById(hitId) as { dispatchEvent?: (event: Event) => void } | null;
        element?.dispatchEvent?.(new Event('click'));
        return;
      }
    }
  }

  private hitOverlay(overlay: Overlay): boolean {
    const mesh = overlay.mesh;
    mesh.updateWorldMatrix(true, false);
    mesh.getWorldPosition(this.worldPos);
    mesh.getWorldDirection(this.panelNormal);
    const denom = this.rayDir.dot(this.panelNormal);
    if (Math.abs(denom) < 1e-5) return false;
    const t = this.panelDelta.copy(this.worldPos).sub(this.rayOrigin).dot(this.panelNormal) / denom;
    if (!(t > 0.05) || t > 4) return false;
    this.hitLocal.copy(this.rayOrigin).addScaledVector(this.rayDir, t);
    mesh.worldToLocal(this.hitLocal);
    const halfW = overlay.widthM / 2;
    const halfH = overlay.heightM / 2;
    return Math.abs(this.hitLocal.x) <= halfW && Math.abs(this.hitLocal.y) <= halfH;
  }

  private buttonAt(
    panelId: 'ObservePanel' | 'LaunchPanel',
    root: Object3D,
    ids: readonly string[],
    fallbackW: number,
    fallbackH: number,
  ): string | null {
    const asset = asUiKit(root);
    if (asset == null) return null;
    const panel = this.panelCm(root, fallbackW, fallbackH);
    const overlay = this.overlays.get(panelId);
    const scaleX = overlay?.mesh.scale.x ?? 1;
    const scaleY = overlay?.mesh.scale.y ?? 1;
    const hitX = this.hitLocal.x * scaleX * (panel.width > 5 ? 100 : 1);
    const hitY = this.hitLocal.y * scaleY * (panel.height > 5 ? 100 : 1);
    for (const id of ids) {
      if (!id.startsWith('Btn_') && !id.startsWith('Nav_')) continue;
      const element = asset.getElementById(id) as UiElement | null;
      if (element == null || !isShown(element)) continue;
      const size = readPair(element.size);
      const center = panelCenter(element);
      if (size == null || center == null) continue;
      if (Math.abs(hitX - center[0]) <= size[0] / 2 && Math.abs(hitY - center[1]) <= size[1] / 2) {
        return id;
      }
    }
    return null;
  }

  private createOverlay(id: string, fallbackW: number, fallbackH: number): Overlay {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 896;
    const texture = new CanvasTexture(canvas);
    const mesh = new Mesh(
      new PlaneGeometry(fallbackW / 100, fallbackH / 100),
      new MeshBasicMaterial({
        map: texture,
        transparent: false,
        depthWrite: false,
        depthTest: true,
      }),
    );
    mesh.name = `${id}-tr-text`;
    mesh.raycast = () => undefined;
    mesh.renderOrder = 10;
    mesh.frustumCulled = false;
    const entity = this.world.createTransformEntity(mesh);
    if (entity.object3D != null) entity.object3D.name = `${id}-tr-text`;
    return {
      canvas,
      texture,
      mesh,
      lastKey: '',
      widthM: fallbackW / 100,
      heightM: fallbackH / 100,
      hoverId: '',
      pressId: '',
    };
  }

  private panelCm(
    root: Object3D,
    fallbackW: number,
    fallbackH: number,
  ): { width: number; height: number } {
    const asset = asUiKit(root);
    const kit =
      asset == null
        ? null
        : (asset as UIKitMLAsset & {
            document: { computedSize: { width: number; height: number } };
          });
    const widthCm = kit == null ? fallbackW : kit.document.computedSize.width;
    const heightCm = kit == null ? fallbackH : kit.document.computedSize.height;
    return {
      width: widthCm > 1 ? widthCm : widthCm > 0.05 ? widthCm * 100 : fallbackW,
      height: heightCm > 1 ? heightCm : heightCm > 0.05 ? heightCm * 100 : fallbackH,
    };
  }

  private place(root: Object3D, overlay: Overlay, fallbackW: number, fallbackH: number): void {
    const size = this.panelCm(root, fallbackW, fallbackH);
    if (overlay.mesh.parent !== root) root.add(overlay.mesh);
    overlay.mesh.position.set(0, 0, 0.012);
    overlay.mesh.quaternion.identity();
    overlay.mesh.scale.set(size.width / fallbackW, size.height / fallbackH, 1);
  }

  private draw(
    root: Object3D,
    ids: readonly string[],
    overlay: Overlay,
    fallbackW: number,
    fallbackH: number,
  ): void {
    const asset = asUiKit(root);
    if (asset == null) return;
    const panelSize = this.panelCm(root, fallbackW, fallbackH);
    const panelW = panelSize.width;
    const panelH = panelSize.height;
    const labels: Array<{ id: string; text: string; cx: number; cy: number; w: number; h: number; button: boolean }> =
      [];
    root.updateWorldMatrix(true, true);
    for (const id of ids) {
      const element = asset.getElementById(id) as UiElement | null;
      if (element == null || !isShown(element)) continue;
      const text = collectText(element);
      if (text.length === 0) continue;
      const size = readPair(element.size);
      if (size == null) continue;
      const meters = size[0] > 0 && size[0] < 2;
      const w = meters && panelW > 5 ? size[0] * 100 : size[0];
      const h = meters && panelH > 5 ? size[1] * 100 : size[1];
      if (w < 0.4 || h < 0.4) continue;
      const accumulated = panelCenter(element);
      let cx: number;
      let cy: number;
      if (accumulated != null) {
        cx = accumulated[0];
        cy = accumulated[1];
      } else {
        const object = element as UiElement & Partial<Object3D>;
        if (typeof object.getWorldPosition !== 'function') continue;
        object.updateWorldMatrix?.(true, false);
        object.getWorldPosition(this.worldPos);
        root.worldToLocal(this.worldPos);
        cx = this.worldPos.x;
        cy = this.worldPos.y;
      }
      if (meters && panelW > 5) {
        cx *= 100;
        cy *= 100;
      }
      labels.push({
        id,
        text,
        cx,
        cy,
        w,
        h,
        button: id.startsWith('Btn_') || id.startsWith('Nav_'),
      });
    }
    const key = `${this.fontsReady ? '1' : '0'}|${overlay.hoverId}|${overlay.pressId}|${panelW.toFixed(1)}x${panelH.toFixed(1)}|${labels
      .map((item) => `${item.text}@${item.cx.toFixed(1)},${item.cy.toFixed(1)},${item.w.toFixed(1)}x${item.h.toFixed(1)}`)
      .join('|')}`;
    if (key === overlay.lastKey) return;
    overlay.lastKey = key;

    const ctx = overlay.canvas.getContext('2d');
    if (ctx == null) return;
    ctx.clearRect(0, 0, overlay.canvas.width, overlay.canvas.height);
    if (labels.length === 0) {
      overlay.mesh.visible = false;
      overlay.texture.needsUpdate = true;
      return;
    }
    overlay.mesh.visible = true;
    ctx.fillStyle = '#091321';
    ctx.fillRect(0, 0, overlay.canvas.width, overlay.canvas.height);
    ctx.strokeStyle = '#176B78';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, overlay.canvas.width - 8, overlay.canvas.height - 8);
    for (const label of labels) {
      const x = ((label.cx + panelW / 2) / panelW) * overlay.canvas.width;
      const y = ((panelH / 2 - label.cy) / panelH) * overlay.canvas.height;
      const w = (label.w / panelW) * overlay.canvas.width;
      const h = (label.h / panelH) * overlay.canvas.height;
      if (label.button) {
        const hovered = overlay.hoverId === label.id;
        const pressed = overlay.pressId === label.id;
        ctx.fillStyle = pressed ? '#b58a49' : hovered ? '#1d4d5a' : '#122033';
        ctx.fillRect(x - w / 2, y - h / 2, w, h);
        ctx.strokeStyle = hovered || pressed ? '#f3c889' : '#3d5368';
        ctx.lineWidth = hovered || pressed ? 4 : 2;
        ctx.strokeRect(x - w / 2, y - h / 2, w, h);
      }
      const body = !label.button && (label.id.endsWith('Info') || label.id.endsWith('Hint') || label.id === 'ModeLabel');
      ctx.fillStyle = label.button ? '#fbf6e7' : body ? '#f4efe4' : '#f3c889';
      const maxTextW = Math.max(24, w - 16);
      if (body) {
        this.drawWrapped(ctx, label.text, x, y, maxTextW, Math.max(18, h - 8), label.id === 'TourInfo' ? 32 : 28);
      } else {
        const fontPx = Math.max(20, Math.min(48, h * 0.5));
        ctx.font = `700 ${fontPx}px "Noto Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label.text, x, y, maxTextW);
      }
    }
    overlay.texture.needsUpdate = true;
  }

  private drawWrapped(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    maxWidth: number,
    maxHeight: number,
    preferredPx: number,
  ): void {
    let fontPx = preferredPx;
    let lines = this.wrapLines(ctx, text, maxWidth, fontPx);
    while (fontPx > 22 && lines.length * fontPx * 1.28 > maxHeight) {
      fontPx -= 1;
      lines = this.wrapLines(ctx, text, maxWidth, fontPx);
    }
    const lineH = fontPx * 1.28;
    const maxLines = Math.max(1, Math.floor(maxHeight / lineH));
    const shown = lines.slice(0, maxLines);
    const last = shown[shown.length - 1];
    if (lines.length > maxLines && last != null) {
      shown[shown.length - 1] = `${last.replace(/\s+\S*$/, '')}...`;
    }
    const blockH = shown.length * lineH;
    let cursorY = y - blockH / 2 + lineH / 2;
    ctx.font = `700 ${fontPx}px "Noto Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const left = x - maxWidth / 2;
    for (const line of shown) {
      ctx.fillText(line, left, cursorY);
      cursorY += lineH;
    }
  }

  private wrapLines(
    ctx: CanvasRenderingContext2D,
    text: string,
    maxWidth: number,
    fontPx: number,
  ): string[] {
    ctx.font = `700 ${fontPx}px "Noto Sans", sans-serif`;
    const words = text.split(/\s+/).filter((word) => word.length > 0);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const next = current.length === 0 ? word : `${current} ${word}`;
      if (current.length > 0 && ctx.measureText(next).width > maxWidth) {
        lines.push(current);
        current = word;
      } else {
        current = next;
      }
    }
    if (current.length > 0) lines.push(current);
    return lines.length > 0 ? lines : [''];
  }
}
