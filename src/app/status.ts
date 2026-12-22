export type StatusKind = 'info' | 'ok' | 'error';

function requireElement(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLElement)) {
    throw new Error(`Missing #${id} in the launch screen.`);
  }
  return element;
}

function requireButton(id: string): HTMLButtonElement {
  const element = requireElement(id);
  if (!(element instanceof HTMLButtonElement)) {
    throw new Error(`#${id} is not a button.`);
  }
  return element;
}

export function setText(id: string, value: string): void {
  requireElement(id).textContent = value;
}

export function setMessage(value: string, kind: StatusKind = 'info'): void {
  const message = requireElement('status-message');
  message.textContent = value;
  message.dataset.kind = kind;
}

export function setImmersiveUi(immersive: boolean): void {
  const launch = requireElement('launch-screen');
  const review = new URLSearchParams(window.location.search).has('review');
  launch.dataset.immersive = immersive || review ? 'true' : 'false';
  const enter = requireButton('enter-xr');
  const exit = requireButton('exit-xr');
  enter.hidden = immersive;
  exit.hidden = !immersive;
}

export function setEnterEnabled(enabled: boolean): void {
  requireButton('enter-xr').disabled = !enabled;
}

export function bindXrButtons(onEnter: () => void, onExit: () => void): void {
  requireButton('enter-xr').addEventListener('click', onEnter);
  requireButton('exit-xr').addEventListener('click', onExit);
}
