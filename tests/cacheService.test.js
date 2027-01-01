import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

const createStorageMock = () => {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
    clear: () => store.clear(),
    key: (i) => Array.from(store.keys())[i] ?? null,
    get length() {
      return store.size;
    },
    _keys: () => Array.from(store.keys())
  };
};

// Proxy so Object.keys(localStorage) works like browser Storage
const installLocalStorageMock = () => {
  const raw = createStorageMock();
  globalThis.localStorage = new Proxy(raw, {
    ownKeys: () => raw._keys(),
    getOwnPropertyDescriptor: (target, prop) => {
      if (raw._keys().includes(prop)) {
        return { enumerable: true, configurable: true, value: raw.getItem(prop) };
      }
      return Object.getOwnPropertyDescriptor(target, prop);
    }
  });
  return raw;
};

installLocalStorageMock();
const { CacheService } = await import('../src/services/CacheService.js');

describe('CacheService (localStorage fallback & TTL)', () => {
  beforeEach(() => {
    installLocalStorageMock();
  });

  it('stores and retrieves cached data within TTL', async () => {
    await CacheService.set('searchresult_132_00704_1001_999_khasra_2', [{ khata_number: '10' }]);
    const hit = await CacheService.get('searchresult_132_00704_1001_999_khasra_2', 60_000);
    assert.deepEqual(hit, [{ khata_number: '10' }]);
  });

  it('returns null and deletes entry when TTL has expired', async () => {
    globalThis.localStorage.setItem(
      'fasli_132_00704_1001',
      JSON.stringify({ data: [{ value: '999' }], timestamp: Date.now() - 5000 })
    );

    const hit = await CacheService.get('fasli_132_00704_1001', 1000);
    assert.equal(hit, null);
    assert.equal(globalThis.localStorage.getItem('fasli_132_00704_1001'), null);
  });

  it('reads legacy plain-array village cache entries', async () => {
    globalThis.localStorage.setItem('village_132_00704', JSON.stringify([{ vcode: '1001' }]));
    const hit = await CacheService.get('village_132_00704');
    assert.deepEqual(hit, [{ vcode: '1001' }]);
  });

  it('clears only cache prefixes while preserving user preferences', async () => {
    globalThis.localStorage.setItem('app_theme', 'dark');
    await CacheService.set('village_132_00704', [{ vcode: '1' }]);
    await CacheService.set('owners_132_00704_1', [{ name: 'A' }]);

    await CacheService.clearCaches(['village_', 'fasli_', 'searchresult_', 'owners_']);
    assert.equal(globalThis.localStorage.getItem('app_theme'), 'dark');
    assert.equal(await CacheService.get('village_132_00704'), null);
    assert.equal(await CacheService.get('owners_132_00704_1'), null);
  });
});
