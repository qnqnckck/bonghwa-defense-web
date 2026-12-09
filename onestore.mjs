import { createSDK } from 'https://h5sdk.onestore.net/lib/v1.2.0/onestore-h5-sdk.min.js';
import { startGame } from './start.mjs';

const sdk = createSDK();
const placementId = "";
let supported = false;

const store = {
  async status() {
    return { adsOnly: true, owned: false, ready: false, price: '' };
  },
  async buy() {},
  async reward(token) {
    if (!supported || !placementId || !sdk.ads.isSupported('rewarded') || !sdk.ads.isSupported('getRewardStatus')) return 'unavailable';
    const result = await sdk.ads.showRewardedAsync({ placementId, requestId: token, timeoutMs: 180000 });
    if (result.status !== 'rewarded' || result.requestId !== token) return 'unavailable';
    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      const reward = await sdk.ads.getRewardStatusAsync(token);
      if (reward.requestId !== token || reward.status === 'failed') return 'unavailable';
      if (reward.status === 'received') return 'earned';
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    return 'unavailable';
  },
};

sdk.on('pause', () => window.bonghwaLifecycle?.('pause'));
sdk.on('resume', event => window.bonghwaLifecycle?.('resume', event.ringerSilent));
sdk.on('exit', () => window.bonghwaLifecycle?.('exit'));
const info = await sdk.initializeAsync();
if (!info.err) {
  supported = true;
  const inset = info.safeArea;
  const viewport = document.getElementById('game');
  if (inset) viewport.style.inset = `${inset.top}px ${inset.right}px ${inset.bottom}px ${inset.left}px`;
}
await startGame(store, {
  progress: value => { if (supported) sdk.setLoadingProgress(value); },
  started: async () => {
    if (!supported) return;
    window.bonghwaLifecycle?.('resume', info.ringerSilent);
    sdk.setLoadingProgress(100);
    await sdk.startGameAsync();
  },
});
