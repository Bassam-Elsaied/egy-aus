import test from 'node:test';
import assert from 'node:assert/strict';
import { contentMediaIds, isImageRef, isVideoRef, publicMediaUrl, validPageImages, validServiceMedia } from '../src/content/media-ref.ts';
import { fallbackServices, resolveServices, validServices } from '../src/content/services.ts';

test('collects uploaded references across sections, hidden products and blocks without duplicates', () => {
  assert.deepEqual(contentMediaIds(
    { logo: '/logo.webp', heroVideo: '/api/v1/media/video1', copy: { 'image:footer': '/api/v1/media/cover' } },
    [{ hidden: true, img: '/api/v1/media/p1', video: '/api/v1/media/video1' }],
    [{ image: 'https://example.org/p.png', video: '/api/v1/media/old' }],
  ), ['video1', 'cover', 'p1', 'old']);
  assert.deepEqual(contentMediaIds(
    { services: [{ image: '/api/v1/media/svc1', video: '/api/v1/media/svcvid' }] },
    [],
    [],
  ), ['svc1', 'svcvid']);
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
  assert.equal(isImageRef('/hero-wheat.webp'), true);
  assert.equal(isImageRef('https://cdn.example/image.webp'), true);
  assert.equal(isImageRef('javascript:alert(1)'), false);
  assert.equal(isImageRef('/../secret.webp'), false);
});

test('service cards accept optional image or video media', () => {
  assert.ok(validServiceMedia(undefined));
  assert.ok(validServiceMedia({ servicesItem1Image: '/hero-wheat.webp', servicesItem1Video: '' }));
  assert.ok(validServiceMedia({ servicesItem2Image: '/api/v1/media/abc123', servicesItem2Video: '/api/v1/media/vid1' }));
  assert.equal(validServiceMedia({ servicesItem1Image: 'javascript:alert(1)' }), false);
  assert.equal(validServiceMedia({ servicesItem3Video: 'http://example.com/a.mp4' }), false);
});

test('falls back to the six default services until a catalog is saved', () => {
  assert.equal(fallbackServices().length, 6);
  assert.equal(resolveServices(null, {}).length, 6);
  assert.equal(resolveServices([], {}).length, 0);
  assert.ok(validServices(undefined));
  assert.ok(validServices(fallbackServices()));
  assert.equal(validServices([{ id: 'x', title: '', body: 'a', details: 'b', image: '/fields.webp' }]), false);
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
