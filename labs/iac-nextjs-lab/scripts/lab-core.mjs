import { createHash } from 'node:crypto';
export function validateConfig(c) {
  for (const key of ['profile', 'namespace', 'imageRepository']) {
    if (typeof c[key] !== 'string' || !/^[a-z][a-z0-9-]{0,61}[a-z0-9]$/.test(c[key])) {
      throw new Error(`${key}: usa 2–63 letras minúsculas, números o guiones.`);
    }
  }
  for (const [key, min, max] of [['cpus', 2, 16], ['memoryMB', 2048, 32768], ['replicas', 1, 5], ['localPort', 1024, 65535]]) {
    if (!Number.isInteger(c[key]) || c[key] < min || c[key] > max) throw new Error(`${key}: entero entre ${min} y ${max}.`);
  }
  if (!/^(stable|v\d+\.\d+\.\d+)$/.test(c.kubernetesVersion)) throw new Error('kubernetesVersion: usa stable o vX.Y.Z.');
  for (const key of ['title', 'message']) {
    if (typeof c[key] !== 'string' || c[key].length > 500) throw new Error(`${key}: texto de hasta 500 caracteres.`);
  }
  return c;
}
export function fingerprint(parts) {
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}
export function assertIdentity(previous, c, kubeconfigPath) {
  if (previous && (previous.kube_context !== c.profile || previous.namespace !== c.namespace || previous.kubeconfig_path !== kubeconfigPath)) {
    throw new Error('Cambió profile, namespace o kubeconfig. Restaura la configuración y destruye el laboratorio anterior antes de cambiar su identidad.');
  }
}
export function hasManagedResources(state) {
  return (state.resources || []).some(r => r.mode === 'managed' && (r.instances || []).length > 0);
}
