import assert from 'node:assert/strict';
import { after, test } from 'node:test';

process.env.NODE_ENV ??= 'test';
process.env.DATABASE_URL ??= 'postgresql://unused:unused@127.0.0.1:5432/unused';
process.env.HOST ??= '127.0.0.1';
process.env.PORT ??= '4100';

const { buildApp } = await import('./app.js');
const app = await buildApp();

after(async () => app.close());

test('health route reports the API process is alive', async () => {

  const response = await app.inject({ method: 'GET', url: '/health' });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), {
    service: 'rajan-social-api',
    status: 'ok',
  });
  assert.ok(response.headers['x-content-type-options']);
});


test('root route explains the current API preview scope', async () => {
  const response = await app.inject({ method: 'GET', url: '/' });

  assert.equal(response.statusCode, 200);
  assert.equal(response.json().name, 'Rajan Social API');
  assert.equal(response.json().note, 'Backend foundation preview only. Authentication and social features are not enabled yet.');
});
