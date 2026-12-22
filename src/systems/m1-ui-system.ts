import { createSystem } from '@iwsdk/core';
import type { UIKit, UIKitMLAsset } from '@iwsdk/core';
import { M1ExperienceState } from '../components/m1-state.js';
import { M1AstrolabeSystem } from './m1-astrolabe-system.js';
import type { ObservationPointId } from './m1-comfort-system.js';

export class M1UiSystem extends createSystem({
  state: { required: [M1ExperienceState] },
}) {
  public override init(): void {
    const panel = this.world.getSceneObject<UIKitMLAsset>('ObservePanel');
    if (panel == null) {
      return;
    }
    const title = panel.getElementById<UIKit.Text>('StarTitle');
    const info = panel.getElementById<UIKit.Text>('StarInfo');
    const resetAstrolabe = panel.getElementById('Btn_ResetAstrolabe');
    const resetView = panel.getElementById('Btn_ResetView');
    const observe = panel.getElementById('Btn_Observe');
    const entrance = panel.getElementById('Btn_Entrance');
    const table = panel.getElementById('Btn_Table');
    const sources = panel.getElementById('Btn_Sources');
    const sourceInfo = panel.getElementById<UIKit.Text>('SourceInfo');
    if (title != null) title.name = 'StarTitle';
    if (info != null) info.name = 'StarInfo';
    if (resetAstrolabe != null) resetAstrolabe.name = 'Btn_ResetAstrolabe';

    const onResetAstrolabe = () => {
      const system = this.world.getSystem(M1AstrolabeSystem);
      system?.reset();
    };
    const goTo = (id: ObservationPointId) => {
      const state = this.queries.state.entities.values().next().value;
      state?.setValue(M1ExperienceState, 'observationPoint', id);
    };
    const onResetView = () => {
      goTo('terrace-center');
    };
    const onObserve = () => {
      goTo('observe');
    };
    const onEntrance = () => {
      goTo('entrance');
    };
    const onTable = () => {
      goTo('table');
    };
    const onSources = () => {
      sourceInfo?.setProperties({
        text: 'HYG 4.4 CC BY-SA 4.0. ESA Hipparcos kredisi. Julyen 1437-07-05 22:00 yerel ortalama zaman.',
      });
    };
    resetAstrolabe?.addEventListener('click', onResetAstrolabe);
    resetView?.addEventListener('click', onResetView);
    observe?.addEventListener('click', onObserve);
    entrance?.addEventListener('click', onEntrance);
    table?.addEventListener('click', onTable);
    sources?.addEventListener('click', onSources);
    this.cleanupFuncs.push(() => {
      resetAstrolabe?.removeEventListener('click', onResetAstrolabe);
      resetView?.removeEventListener('click', onResetView);
      observe?.removeEventListener('click', onObserve);
      entrance?.removeEventListener('click', onEntrance);
      table?.removeEventListener('click', onTable);
      sources?.removeEventListener('click', onSources);
    });
  }

  public override update(): void {
    const entity = this.queries.state.entities.values().next().value;
    const panel = this.world.getSceneObject<UIKitMLAsset>('ObservePanel');
    if (entity == null || panel == null) {
      return;
    }
    const name = entity.getValue(M1ExperienceState, 'selectedStar') ?? '';
    const infoText = entity.getValue(M1ExperienceState, 'selectedStarInfo') ?? '';
    panel.getElementById<UIKit.Text>('StarTitle')?.setProperties({
      text: name.length > 0 ? name : 'Yildiz secilmedi',
    });
    panel.getElementById<UIKit.Text>('StarInfo')?.setProperties({
      text:
        infoText.length > 0
          ? infoText
          : 'Kontrolcu isini ile bir yildiza bakip tetikleyin.',
    });
  }
}
