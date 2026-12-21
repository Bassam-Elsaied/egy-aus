import { timingSafeEqual } from 'node:crypto';

export function authorized(req) {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return false;
  const expected = Buffer.from('Basic ' + Buffer.from('admin:' + password).toString('base64'));
  const actual = Buffer.from(req.headers.authorization || '');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
