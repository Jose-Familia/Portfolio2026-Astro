import assert from 'node:assert/strict';
const base = process.env.LAB_URL || 'http://127.0.0.1:3000';
const expectedEnv = process.env.EXPECT_ENV;
const expectedMessage = process.env.EXPECT_MESSAGE;
async function get(path) {
  const response = await fetch(new URL(path, base), { signal: AbortSignal.timeout(10000), cache: 'no-store' });
  assert.equal(response.status, 200, `${path}: HTTP 200 esperado`);
  return response;
}
const health = await (await get('/api/health')).json();
assert.equal(health.status, 'ok');
const response = await get('/api/info');
assert.match(response.headers.get('cache-control'), /no-store/);
const info = await response.json();
for (const key of ['environment', 'version', 'pod', 'namespace', 'node', 'message', 'timestamp']) assert.equal(typeof info[key], 'string', key);
assert.ok(Number.isFinite(Date.parse(info.timestamp)));
if (expectedEnv) assert.equal(info.environment, expectedEnv);
if (expectedMessage) assert.equal(info.message, expectedMessage);
if (expectedEnv === 'minikube') {
  assert.notEqual(info.pod, 'fuera-de-kubernetes');
  assert.notEqual(info.namespace, 'local');
  assert.notEqual(info.node, 'local');
}
assert.match(await (await get('/')).text(), /Del código/);
assert.match((await get('/mark.svg')).headers.get('content-type'), /image\/svg\+xml/);
console.log('Smoke HTTP OK: página, health, configuración dinámica y recurso estático.');
console.log(JSON.stringify(info, null, 2));
