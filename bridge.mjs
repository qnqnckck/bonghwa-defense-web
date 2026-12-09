export function installStoreBridge(store) {
  const messages = { status: [], reward: [] };
  let purchasing = false;
  let rewarding = false;
  let refreshing;
  function refresh() {
    if (!refreshing) {
      refreshing = Promise.resolve().then(() => store.status()).finally(() => { refreshing = undefined; });
    }
    return refreshing;
  }
  window.bonghwaStore = {
    poll(channel) {
      const queue = messages[channel];
      return queue?.length ? JSON.stringify(queue.splice(0)) : '';
    },
    async request(action, token) {
      if (action === 'reward') {
        if (rewarding) {
          messages.reward.push({ kind: 'reward', token, earned: false });
          return;
        }
        rewarding = true;
        let earned = false;
        try { earned = await store.reward(token) === 'earned'; }
        catch { /* A canceled or unavailable ad cannot grant a wave retry. */ }
        finally {
          rewarding = false;
          messages.reward.push({ kind: 'reward', token, earned });
        }
        return;
      }
      try {
        if (action === 'buy') {
          if (purchasing) return;
          purchasing = true;
          await store.buy();
        }
        messages.status.push({ kind: 'status', ...await refresh() });
      } catch {
        messages.status.push({ kind: 'status', ready: false, price: '' });
      } finally {
        if (action === 'buy') purchasing = false;
      }
    },
  };
}
