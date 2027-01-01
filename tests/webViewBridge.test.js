import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

globalThis.window = globalThis.window || {};
const { default: webViewBridge } = await import('../src/WebViewBridge.js');

describe('WebViewBridge', () => {
  beforeEach(() => {
    webViewBridge.webViewBReady = true;
    webViewBridge.pending.clear();
    delete globalThis.window.AndroidBridge;
  });

  it('rejects immediately when AndroidBridge is unavailable', async () => {
    await assert.rejects(
      () => webViewBridge.executeInWebViewB('return 1', 100),
      /AndroidBridge is not available/
    );
  });

  it('rejects on timeout when AndroidBridge never responds', async () => {
    globalThis.window.AndroidBridge = {
      postMessage: () => {}
    };

    await assert.rejects(
      () => webViewBridge.executeInWebViewB('return 1', 30),
      /Request timed out/
    );
    assert.equal(webViewBridge.pending.size, 0);
  });

  it('resolves when __onAndroidResponse delivers a matching success payload', async () => {
    globalThis.window.AndroidBridge = {
      postMessage: (raw) => {
        const msg = JSON.parse(raw);
        setTimeout(() => {
          globalThis.window.__onAndroidResponse(
            JSON.stringify({ responseId: msg.requestId, success: true, result: { ok: true } })
          );
        }, 5);
      }
    };

    const result = await webViewBridge.executeInWebViewB('return 1', 500);
    assert.deepEqual(result, { ok: true });
  });
});
