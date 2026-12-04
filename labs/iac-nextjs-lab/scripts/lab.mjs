import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve, delimiter } from 'node:path';
import { homedir } from 'node:os';
import { randomBytes } from 'node:crypto';
import { validateConfig, fingerprint, assertIdentity, hasManagedResources } from './lab-core.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tf = join(root, 'terraform');
const configPath = join(root, 'lab.config.json');
const runtimePath = join(tf, 'runtime.auto.tfvars.json');
const planPath = join(tf, 'lab.tfplan');
const receiptPath = join(tf, 'lab.tfplan.json');
const statePath = join(tf, 'terraform.tfstate');
const service = 'iac-next-web';
function json(path) { return JSON.parse(readFileSync(path, 'utf8')); }
function writeJson(path, value) { writeFileSync(path, JSON.stringify(value, null, 2) + '\n'); }
function removePlan() { for (const path of [planPath, receiptPath]) rmSync(path, { force: true }); }
function run(command, args = [], capture = false) {
  console.log(`\n> ${command} ${args.map(a => /\s/.test(a) ? JSON.stringify(a) : a).join(' ')}`);
  const result = spawnSync(command, args, {
    cwd: root, shell: false, stdio: capture ? 'pipe' : 'inherit', encoding: 'utf8',
    env: { ...process.env, KUBECONFIG: kubeconfigPath, NEXT_TELEMETRY_DISABLED: '1' },
  });
  if (result.error) throw new Error(`${command}: ${result.error.message}. Ejecuta npm run lab:doctor.`);
  if (result.status !== 0) throw new Error(`${command} terminó con código ${result.status ?? result.signal}.${capture ? '\n' + result.stderr : ''}`);
  return result.stdout?.trim() || '';
}
function terraform(...args) { return run('terraform', [`-chdir=${tf}`, ...args]); }
function kubectl(...args) { return run('kubectl', [`--kubeconfig=${kubeconfigPath}`, `--context=${c.profile}`, '-n', c.namespace, ...args]); }
function clusterReady() { run('minikube', ['-p', c.profile, 'status']); }
function getRuntime() {
  if (!existsSync(runtimePath)) throw new Error('Falta la imagen del laboratorio. Ejecuta npm run lab:build.');
  const previous = json(runtimePath);
  assertIdentity(previous, c, kubeconfigPath);
  return previous;
}
function runtime(image) {
  return { kubeconfig_path: kubeconfigPath, kube_context: c.profile, namespace: c.namespace,
    image, replicas: c.replicas, app_title: c.title, app_message: c.message,
    app_version: image.slice(image.lastIndexOf(':') + 1) };
}
function inputsHash() {
  const names = readdirSync(tf).filter(n => n.endsWith('.tf') || n.endsWith('.tfvars') || n.endsWith('.tfvars.json') || n === '.terraform.lock.hcl').sort();
  return fingerprint([readFileSync(configPath, 'utf8'), ...names.map(n => [n, readFileSync(join(tf, n), 'utf8')])]);
}
let c, kubeconfigPath;
try {
  c = validateConfig(json(configPath));
  const kubeEnv = process.env.KUBECONFIG;
  if (kubeEnv && kubeEnv.split(delimiter).length > 1) throw new Error('Usa una sola ruta KUBECONFIG para este laboratorio.');
  kubeconfigPath = resolve(kubeEnv || join(homedir(), '.kube', 'config'));
  if (existsSync(runtimePath)) assertIdentity(json(runtimePath), c, kubeconfigPath);
  const action = process.argv[2];
  switch (action) {
    case 'doctor': {
      const checks = [['node', ['--version']], ['docker', ['version']], ['minikube', ['version']], ['kubectl', ['version', '--client']], ['terraform', ['version']]];
      let failures = 0;
      for (const [command, args] of checks) {
        try { run(command, args); } catch (error) { failures++; console.error(error.message); }
      }
      if (failures) throw new Error(`${failures} comprobaciones fallaron. Revisa docs/01-guia.md.`);
      console.log('\nHerramientas disponibles. Aún falta crear o verificar el clúster.');
      break;
    }
    case 'up':
      run('docker', ['info']);
      run('minikube', ['start', '-p', c.profile, '--driver=docker', '--keep-context', `--cpus=${c.cpus}`, `--memory=${c.memoryMB}`, `--kubernetes-version=${c.kubernetesVersion}`]);
      clusterReady();
      break;
    case 'build': {
      clusterReady();
      const tag = `${new Date().toISOString().replace(/[-:.TZ]/g, '')}-${randomBytes(3).toString('hex')}`;
      const image = `${c.imageRepository}:${tag}`;
      run('docker', ['build', '--tag', image, root]);
      run('minikube', ['-p', c.profile, 'image', 'load', '--daemon', image]);
      writeJson(runtimePath, runtime(image));
      removePlan();
      console.log(`\nImagen cargada: ${image}. Continúa con npm run lab:plan.`);
      break;
    }
    case 'plan': {
      clusterReady();
      const previous = getRuntime();
      writeJson(runtimePath, runtime(previous.image));
      removePlan();
      terraform('init', '-input=false');
      terraform('fmt', '-check', '-recursive');
      terraform('validate');
      terraform('plan', '-input=false', '-out=lab.tfplan');
      writeJson(receiptPath, { inputs: inputsHash(), plan: fingerprint([readFileSync(planPath).toString('base64')]) });
      console.log('\nRevisa el plan mostrado. Para aplicarlo: npm run lab:apply.');
      break;
    }
    case 'apply': {
      clusterReady(); getRuntime();
      if (!existsSync(planPath) || !existsSync(receiptPath)) throw new Error('Primero ejecuta npm run lab:plan.');
      const receipt = json(receiptPath);
      if (receipt.inputs !== inputsHash() || receipt.plan !== fingerprint([readFileSync(planPath).toString('base64')])) throw new Error('Cambió el código, la configuración o el plan. Ejecuta npm run lab:plan de nuevo.');
      try { terraform('apply', '-input=false', 'lab.tfplan'); } finally { removePlan(); }
      kubectl('rollout', 'status', `deployment/${service}`, '--timeout=300s');
      console.log('\nDespliegue aplicado. Ejecuta npm run lab:open y visita http://127.0.0.1:' + c.localPort);
      break;
    }
    case 'status':
      clusterReady(); kubectl('get', 'deploy,pods,svc,configmap', '-o', 'wide'); break;
    case 'open':
      clusterReady();
      console.log(`\nAbre http://127.0.0.1:${c.localPort}. Mantén esta terminal abierta; Ctrl+C detiene el acceso.`);
      kubectl('port-forward', `service/${service}`, `${c.localPort}:80`, '--address=127.0.0.1'); break;
    case 'logs':
      kubectl('logs', '-l', `app.kubernetes.io/name=${service}`, '--all-containers=true', '--prefix=true', '--tail=80', '--follow=true'); break;
    case 'destroy':
      clusterReady(); getRuntime(); removePlan();
      terraform('init', '-input=false'); terraform('destroy'); break;
    case 'stop':
      run('minikube', ['-p', c.profile, 'stop']); break;
    case 'delete':
      if (existsSync(statePath) && hasManagedResources(json(statePath))) throw new Error('Terraform aún gestiona recursos. Ejecuta npm run lab:destroy antes de borrar el clúster.');
      run('minikube', ['-p', c.profile, 'delete']);
      removePlan(); rmSync(runtimePath, { force: true }); break;
    default:
      throw new Error('Acción válida: doctor, up, build, plan, apply, status, open, logs, destroy, stop, delete.');
  }
} catch (error) {
  console.error('\nERROR: ' + error.message);
  process.exitCode = 1;
}
