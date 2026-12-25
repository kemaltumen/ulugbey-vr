import {
  CanvasTexture,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  PokeInteractable,
  Pressed,
  RayInteractable,
  createSystem,
  type Entity,
} from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { loadHeritageContent, starCardByHip, type HeritageContent } from '../heritage-education/content.js';
import { buildStarPanelModel, headerDateLine, type StarPanelModel } from '../quest-polish/star-science.js';
import { ensureTurkishFonts } from '../quest-polish/fonts.js';
import { stepStar } from '../quest-polish/quest-polish.js';
import { M1AudioSystem } from './m1-audio-system.js';
import { M1CatalogSystem } from './m1-catalog-system.js';
import { M1SkySystem } from './m1-sky-system.js';

type PanelAction = 'close' | 'prev' | 'next' | 'listen' | 'recenter';

export class M1StarPanelSystem extends createSystem({
  state: { required: [M1ExperienceState] },
  pressed: { required: [RayInteractable, Pressed] },
}) {
  private canvas = document.createElement('canvas');
  private texture: CanvasTexture | null = null;
  private mesh: Mesh | null = null;
  private panelEntity: Entity | null = null;
  private content: HeritageContent | null = null;
  private lastKey = '';
  private listening = false;
  private hits: Mesh[] = [];

  private stateEntity() {
    return this.queries.state.entities.values().next().value;
  }

  public override init(): void {
    this.canvas.width = 1280;
    this.canvas.height = 720;
    this.texture = new CanvasTexture(this.canvas);
    const material = new MeshBasicMaterial({ map: this.texture, transparent: false });
    this.mesh = new Mesh(new PlaneGeometry(1.04, 0.58), material);
    this.mesh.name = 'StarPanel';
    this.panelEntity = this.world.createTransformEntity(this.mesh);
    if (this.panelEntity.object3D != null) this.panelEntity.object3D.name = 'StarPanel';
    this.mesh.visible = false;
    this.addHit('recenter', -0.38, 0.22, 0.22, 0.08);
    this.addHit('close', 0.38, 0.22, 0.22, 0.08);
    this.addHit('prev', -0.32, -0.22, 0.28, 0.08);
    this.addHit('listen', 0, -0.22, 0.28, 0.08);
    this.addHit('next', 0.32, -0.22, 0.28, 0.08);
    void ensureTurkishFonts();
    void loadHeritageContent()
      .then((content) => {
        this.content = content;
      })
      .catch(() => {
        this.content = null;
      });
    this.queries.pressed.subscribe('qualify', (hit) => {
      const action = hit.object3D?.userData.panelAction as PanelAction | undefined;
      if (action == null) return;
      this.handle(action);
    });
  }

  private addHit(action: PanelAction, x: number, y: number, w: number, h: number): void {
    if (this.mesh == null || this.panelEntity == null) return;
    const hit = new Mesh(
      new PlaneGeometry(Math.max(w, 0.065), Math.max(h, 0.065)),
      new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    hit.position.set(x, y, 0.012);
    hit.userData.panelAction = action;
    this.mesh.add(hit);
    const entity = this.world.createTransformEntity(hit, this.panelEntity);
    entity.addComponent(RayInteractable);
    entity.addComponent(PokeInteractable);
    this.hits.push(hit);
  }

  private handle(action: PanelAction): void {
    const state = this.stateEntity();
    const sky = this.world.getSystem(M1SkySystem);
    if (state == null || sky == null) return;
    if (action === 'close') {
      state.setValue(M1ExperienceState, 'starPanelOpen', false);
      this.world.getSystem(M1AudioSystem)?.stopNarration();
      this.listening = false;
      return;
    }
    if (action === 'recenter') {
      const token = (state.getValue(M1ExperienceState, 'panelRecenter') ?? 0) + 1;
      state.setValue(M1ExperienceState, 'panelRecenter', token);
      return;
    }
    const ids = this.visibleIds();
    if (action === 'prev' || action === 'next') {
      const next = stepStar(ids, sky.selectedId, action === 'next' ? 1 : -1);
      if (next == null) return;
      const star = sky.catalogStars().find((item) => item.id === next);
      if (star == null) return;
      sky.setSelected(star.id);
      state.setValue(M1ExperienceState, 'selectedStar', star.proper ?? star.bayer ?? `HYG ${star.id}`);
      state.setValue(M1ExperienceState, 'selectedStarInfo', sky.selectionInfo(star.id));
      this.world.getSystem(M1AudioSystem)?.stopNarration();
      this.listening = false;
      return;
    }
    const audio = this.world.getSystem(M1AudioSystem);
    if (this.listening) {
      audio?.stopNarration();
      this.listening = false;
      return;
    }
    const hip = sky.selectedStar()?.catalog.hip ?? null;
    const card = this.content == null ? undefined : starCardByHip(this.content, hip);
    if (card == null) return;
    this.listening = audio?.playNarration(card.audio) === true;
  }

  private visibleIds(): number[] {
    const catalog = this.world.getSystem(M1CatalogSystem);
    const markers = catalog?.markersNow() ?? [];
    if (markers.length > 0) return markers.map((item) => item.id);
    const sky = this.world.getSystem(M1SkySystem);
    return sky?.catalogStars().filter((star) => star.hip != null).map((star) => star.id) ?? [];
  }

  private model(): StarPanelModel | null {
    const sky = this.world.getSystem(M1SkySystem);
    if (sky == null || sky.selectedId == null) return null;
    const star = sky.catalogStars().find((item) => item.id === sky.selectedId);
    if (star == null) return null;
    const zij = star.hip == null ? undefined : sky.zijRows().find((row) => row.hip === star.hip);
    const card = this.content == null ? undefined : starCardByHip(this.content, star.hip);
    const frame = sky.comparisonFrame();
    return buildStarPanelModel({
      star,
      zij,
      card,
      modernEpoch: frame.modern,
      historicalEpoch: frame.historical,
      headerDate: headerDateLine(sky.epochLabel, sky.hourOffset, sky.mode),
    });
  }

  private draw(model: StarPanelModel): void {
    const ctx = this.canvas.getContext('2d');
    if (ctx == null) return;
    ctx.fillStyle = '#0d1725';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#e2c38a';
    ctx.font = '700 28px "Noto Sans", sans-serif';
    ctx.fillText('ZÎC-İ SULTANÎ', 48, 58);
    ctx.fillStyle = '#f2f5fa';
    ctx.font = '700 42px "Noto Serif", serif';
    ctx.fillText('Uluğ Bey’in gökyüzü', 48, 112);
    ctx.fillStyle = '#e2c38a';
    ctx.font = '700 26px "Noto Sans", sans-serif';
    ctx.fillText(model.headerDate, 48, 152);
    ctx.fillStyle = '#f3c889';
    ctx.font = '700 48px "Noto Serif", serif';
    ctx.fillText(model.name, 48, 230);
    ctx.fillStyle = '#9bd2e4';
    ctx.font = '600 24px "Noto Sans", sans-serif';
    ctx.fillText(`${model.traditionalName}  ·  ${model.constellation}  ·  ${model.magnitude}`, 48, 268);
    const cards = [
      ['Hesaplanan 1437', model.computed1437, '#142133'],
      ['Uluğ Bey kataloğu', model.zijCatalog, '#261d17'],
      ['Hesaplanan günümüz', model.computedToday, '#10262b'],
    ] as const;
    cards.forEach((card, index) => {
      const x = 48 + index * 400;
      ctx.fillStyle = card[2];
      ctx.fillRect(x, 300, 380, 120);
      ctx.fillStyle = '#e1e7ec';
      ctx.font = '700 22px "Noto Sans", sans-serif';
      ctx.fillText(card[0], x + 16, 336);
      ctx.fillStyle = '#f8dca6';
      ctx.font = '700 26px "Noto Sans", sans-serif';
      ctx.fillText(card[1], x + 16, 384);
    });
    ctx.fillStyle = '#cfdae4';
    ctx.font = '600 22px "Noto Sans", sans-serif';
    ctx.fillText(`Katalog ölçüm artığı: ${model.residual}`, 48, 456);
    ctx.fillText(`Tarihsel dönem farkı: ${model.epochDelta}`, 48, 488);
    ctx.fillStyle = '#cbd7e3';
    ctx.font = '500 22px "Noto Sans", sans-serif';
    wrapText(ctx, model.description, 48, 528, 1180, 28);
    drawButton(ctx, 80, 640, 240, 56, 'Önceki yıldız');
    drawButton(
      ctx,
      520,
      640,
      240,
      56,
      this.listening ? 'Durdur' : model.audioPath == null ? 'Ses kaydı yok' : 'Dinle',
    );
    drawButton(ctx, 960, 640, 240, 56, 'Sonraki yıldız');
    drawButton(ctx, 48, 72, 220, 56, 'Ortala');
    drawButton(ctx, 1010, 72, 220, 56, 'Kapat');
    if (this.texture != null) this.texture.needsUpdate = true;
  }

  public override update(): void {
    const state = this.stateEntity();
    if (state == null || this.mesh == null) return;
    const open =
      state.getValue(M1ExperienceState, 'starPanelOpen') === true &&
      state.getValue(M1ExperienceState, 'menusHidden') === true &&
      state.getValue(M1ExperienceState, 'skyOnly') !== true;
    this.mesh.visible = open;
    for (const hit of this.hits) hit.visible = open;
    if (!open) return;
    const model = this.model();
    if (model == null) return;
    const key = `${model.hygId}|${model.headerDate}|${model.computed1437}|${this.listening}|${model.audioPath ?? ''}`;
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.draw(model);
  }
}

function drawButton(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
): void {
  ctx.fillStyle = '#1d2c3d';
  ctx.fillRect(x, y - 40, w, h);
  ctx.strokeStyle = '#42566c';
  ctx.strokeRect(x, y - 40, w, h);
  ctx.fillStyle = '#f4f7fa';
  ctx.font = '700 24px "Noto Sans", sans-serif';
  ctx.fillText(label, x + 18, y);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): void {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const next = line.length === 0 ? word : `${line} ${word}`;
    if (ctx.measureText(next).width > maxWidth) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
      if (yy > y + lineHeight * 2) break;
    } else {
      line = next;
    }
  }
  if (line.length > 0 && yy <= y + lineHeight * 2) ctx.fillText(line, x, yy);
}
