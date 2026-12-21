import test from 'node:test';
import assert from 'node:assert/strict';
import { createAssetCodec } from '../src/enhance/preferences/asset-codec.mjs';
import { normalizeAppearance } from '../src/enhance/preferences/appearance.mjs';

const codec = createAssetCodec(input => normalizeAppearance(input, {}));
const theme = {
  format: 't3code-studio-resource', version: 1, type: 'theme',
  name: 'Example', author: 'Studio', license: 'CC0', revision: 1,
  value: codec.visual({
    version: 1, template: 'custom', bg: 'data:image/webp;base64,QUJD',
    nickname: 'private', title: 'private', shortcuts: [{ prompt: 'private' }],
    projectId: 'private', bgView: { opacity: 30 },
  }, false),
};

test('visual export omits personal data and images by default', async () => {
  assert.equal(theme.value.bg, '');
  assert.equal(theme.value.bgView.opacity, 30);
  assert.ok(!JSON.stringify(theme).includes('private'));
  assert.deepEqual(await codec.validate(JSON.parse(JSON.stringify(theme))), theme);
});

test('resource imports reject unknown fields, invalid metadata and unsupported formats', async () => {
  for (const change of [
    { version: 2 }, { revision: 0 }, { name: '../image' }, { license: '' },
    { path: 'image.png' }, { value: { ...theme.value, prompt: 'private' } },
    { type: 'pet', value: 'https://example.invalid/pet.png' },
    { type: 'pet', value: 'data:image/svg+xml;base64,QUJD' },
    { type: 'pet', value: 'x'.repeat(1500000) },
  ]) await assert.rejects(codec.validate({ ...theme, ...change }));
});
