import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const requireFromVite = createRequire(import.meta.resolve('vite'));
const { build } = requireFromVite('esbuild');

test('Saved sync retries a phone highlight and lets desktop retrieve it without reading progress', async t => {
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL('../src/lib/cloudSync.js', import.meta.url))],
    bundle: true,
    format: 'esm',
    write: false,
    plugins: [{
      name: 'mock-account-api',
      setup(context) {
        context.onResolve({ filter: /^\.\/authClient\.js$/ }, () => ({ path: 'authClient', namespace: 'test' }));
        context.onLoad({ filter: /^authClient$/, namespace: 'test' }, () => ({
          contents: 'export const authRequest = (...args) => globalThis.testSavedRequest(...args);',
        }));
      },
    }],
  });
  t.after(() => {
    delete globalThis.testSavedRequest;
  });

  let storedHighlight;
  let rejectUpload = true;
  globalThis.testSavedRequest = async (path, options) => {
    const kind = path.split('?')[0].slice('/api/'.length);
    if (options?.method === 'POST' && kind === 'highlights') {
      if (rejectUpload) throw new Error('Connection lost');
      storedHighlight = { ...JSON.parse(options.body), createdAt: '2026-12-24T10:02:00Z' };
      return { highlight: storedHighlight };
    }
    if (kind === 'highlights') return { highlights: storedHighlight ? [storedHighlight] : [] };
    if (kind === 'bookmarks' || kind === 'notes') return { [kind]: [] };
    throw new Error(`Unexpected account request: ${path}`);
  };

  const bundle = Buffer.from(outputFiles[0].contents).toString('base64');
  const { mergeCloudCollections, syncSavedCollections } = await import(`data:text/javascript;base64,${bundle}`);
  const key = 'kjv:Gen:1:1';
  let phone = { highlights: {
    [key]: { key, version: 'kjv', bookValue: 'Gen', chapter: 1, verse: 1, color: '#d9a741', savedAt: '2026-12-24T10:00:00Z' },
  } };
  const applyToPhone = cloud => {
    const { merged, localOnly } = mergeCloudCollections(phone, cloud);
    phone = merged;
    return localOnly;
  };

  await assert.rejects(async () => syncSavedCollections(applyToPhone), /Connection lost/);
  assert.equal(phone.highlights[key].color, '#d9a741');
  assert.equal(storedHighlight, undefined);

  rejectUpload = false;
  await syncSavedCollections(applyToPhone);
  assert.equal(storedHighlight?.color, '#d9a741');

  let desktop = {};
  await syncSavedCollections(cloud => {
    const { merged, localOnly } = mergeCloudCollections(desktop, cloud);
    desktop = merged;
    return localOnly;
  });
  assert.equal(desktop.highlights[key].color, phone.highlights[key].color);
});
