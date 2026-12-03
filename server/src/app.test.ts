import assert from 'node:assert/strict';
import { test } from 'node:test';

process.env.NODE_ENV ??= 'test';
process.env.DATABASE_URL ??= 'postgresql://unused:unused@127.0.0.1:5432/unused';
process.env.HOST ??= '127.0.0.1';
process.env.PORT ??= '4100';

const { buildApp } = await import('./app.js');

test('health route reports the API process is alive', async (t) => {
  const app = await buildApp();
  t.after(async () => app.close());

  const response = await app.inject({ method: 'GET', url: '/health' });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), {
    service: 'rajan-social-api',
    status: 'ok',
  });
  assert.ok(response.headers['x-content-type-options']);
});
