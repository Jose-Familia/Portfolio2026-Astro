import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateConfig, fingerprint, assertIdentity, hasManagedResources } from '../scripts/lab-core.mjs';
const config = JSON.parse(readFileSync(new URL('../lab.config.json', import.meta.url), 'utf8'));
test('acepta la configuración distribuida y rechaza parámetros inválidos', () => {
  assert.deepEqual(validateConfig(config), config);
  for (const [key, value] of [['profile', '--delete'], ['namespace', 'a/b'], ['replicas', 1.5], ['replicas', 0], ['localPort', 80], ['kubernetesVersion', '$(command)']]) {
    assert.throws(() => validateConfig({ ...config, [key]: value }));
  }
});
test('impide cambiar accidentalmente el destino de los recursos', () => {
  const previous = { kube_context: config.profile, namespace: config.namespace, kubeconfig_path: '/tmp/kube' };
  assert.doesNotThrow(() => assertIdentity(previous, config, '/tmp/kube'));
  assert.throws(() => assertIdentity(previous, { ...config, profile: 'otro' }, '/tmp/kube'));
  assert.throws(() => assertIdentity(previous, { ...config, namespace: 'otro' }, '/tmp/kube'));
  assert.throws(() => assertIdentity(previous, config, '/tmp/otro'));
});
test('el identificador del plan cambia al modificar entradas o su orden', () => {
  assert.equal(fingerprint(['a', 'bc']), fingerprint(['a', 'bc']));
  assert.notEqual(fingerprint(['a', 'bc']), fingerprint(['ab', 'c']));
  assert.notEqual(fingerprint(['a', 'bc']), fingerprint(['bc', 'a']));
});
test('impide borrar el clúster mientras queden recursos gestionados', () => {
  assert.equal(hasManagedResources({ resources: [] }), false);
  assert.equal(hasManagedResources({ resources: [{ mode: 'data', instances: [{}] }] }), false);
  assert.equal(hasManagedResources({ resources: [{ mode: 'managed', instances: [{}] }] }), true);
});
