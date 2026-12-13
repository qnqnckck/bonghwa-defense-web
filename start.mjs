import { installStoreBridge } from './bridge.mjs';

export async function startGame(store, lifecycle = {}) {
  installStoreBridge(store);
  const canvas = document.getElementById('canvas');
  const engine = new Engine({
    canvas,
    fileSizes: lifecycle.fileSizes ?? {},
    executable: 'beacon',
    mainPack: 'beacon.pck',
    canvasResizePolicy: 2,
    focusCanvas: true,
    persistentPaths: ['/userfs'],
    onProgress: (current, total) => lifecycle.progress?.(total > 0 ? Math.min(99, 100 * current / total) : 0),
  });
  try {
    await engine.startGame();
    await lifecycle.started?.();
    document.getElementById('startup').hidden = true;
  } catch (cause) {
    const error = document.getElementById('error');
    error.hidden = false;
    error.textContent = '게임을 시작하지 못했습니다. 인터넷 연결을 확인하고 다시 실행해 주세요.';
    throw cause;
  }
}
