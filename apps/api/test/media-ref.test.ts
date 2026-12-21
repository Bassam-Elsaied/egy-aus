import test from 'node:test';
import assert from 'node:assert/strict';
import { contentMediaIds, isImageRef, isVideoRef, publicMediaUrl, validPageImages } from '../src/content/media-ref.ts';

test('collects uploaded references across sections, hidden products and blocks without duplicates', () => {
  assert.deepEqual(contentMediaIds(
    { logo: '/logo.webp', heroVideo: '/api/v1/media/video1', copy: { 'image:footer': '/api/v1/media/cover' } },
    [{ hidden: true, img: '/api/v1/media/p1', video: '/api/v1/media/video1' }],
    [{ image: 'https://example.org/p.png', video: '/api/v1/media/old' }],
  ), ['video1', 'cover', 'p1', 'old']);
});

test('page artwork is optional and accepts only known slots with uploads or HTTPS URLs', () => {
  assert.ok(validPageImages(undefined));
  assert.ok(validPageImages({ navHome: 'الرئيسية' }));
  assert.ok(validPageImages({ 'image:footer': 'https://example.com/img.webp', 'image:doctorTile': '/api/v1/media/abc123' }));
  assert.equal(validPageImages({ 'image:unknown': '/api/v1/media/abc123' }), false);
  for (const value of ['http://example.com/a.png', '/other', 'https://?', 42, null, ['test']]) {
    assert.equal(validPageImages({ 'image:grove': value }), false);
  }
});

test('accepts legacy product images and uploaded media paths', () => {
  assert.equal(isImageRef('product-1.webp'), true);
  assert.equal(isImageRef('/api/v1/media/abc123'), true);
  assert.equal(isImageRef('https://cdn.example/image.webp'), true);
  assert.equal(isImageRef('javascript:alert(1)'), false);
});

test('accepts empty or https video references', () => {
  assert.equal(isVideoRef(''), true);
  assert.equal(isVideoRef('/api/v1/media/vid1'), true);
  assert.equal(isVideoRef('http://example.com/a.mp4'), false);
});

test('normalizes legacy asset names to public paths', () => {
  assert.equal(publicMediaUrl('logo.webp'), '/logo.webp');
  assert.equal(publicMediaUrl('/api/v1/media/abc'), '/api/v1/media/abc');
});
