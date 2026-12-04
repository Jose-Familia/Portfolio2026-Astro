"use client";
import { useState } from "react";
import type { runtimeInfo } from "@/lib/runtime";
type Info = ReturnType<typeof runtimeInfo>;
const layers = [
  { name: "Next.js", number: "01", label: "Aplicación", text: "Sirve esta interfaz y las rutas /api/health y /api/info. La configuración se lee en el servidor al atender cada solicitud.", command: "npm run dev" },
  { name: "Docker", number: "02", label: "Empaquetado", text: "Compila la aplicación en varias etapas. La imagen final ejecuta el servidor standalone como usuario sin privilegios.", command: "npm run lab:build" },
  { name: "Minikube", number: "03", label: "Clúster local", text: "Arranca Kubernetes con el driver Docker. Recibe la imagen construida en tu equipo para ejecutarla sin un registro externo.", command: "npm run lab:up" },
  { name: "Terraform", number: "04", label: "Estado deseado", text: "Declara namespace, ConfigMap, Deployment y Service. Compara el estado real con el código y propone los cambios antes de aplicarlos.", command: "npm run lab:plan" },
];
export function Dashboard({ initial }: { initial: Info }) {
  const [info, setInfo] = useState(initial);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [requests, setRequests] = useState(0);
  async function refresh() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/info", { cache: "no-store", signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error("No se pudo consultar la aplicación.");
      const value: Info = await response.json();
      setInfo(value); setRequests(n => n + 1);
    } catch { setError("No se pudo completar la consulta. Revisa el servidor o el port-forward."); }
    finally { setBusy(false); }
  }
  return <main>
    <nav><a className="brand" href="/">▱ <span>infra<span className="muted">/</span>lab</span></a><span className="nav-note">INGENIERÍA EN SISTEMAS · LAB 01</span><a href="/api/health" target="_blank" rel="noreferrer">Health API ↗</a></nav>
    <section className="hero"><div className="eyebrow"><span className="dot"/> INFRAESTRUCTURA COMO CÓDIGO</div><h1>Del código<br/>al <span>clúster.</span></h1><p>Una aplicación. Cuatro herramientas.<br/>Explora cómo se construye y despliega un entorno web reproducible.</p><div className="tags"><span>Next.js</span><span>Docker</span><span>Minikube</span><span>Terraform</span></div></section>
    <section className="runtime"><div className="section-heading"><div><span className="eyebrow">01 / OBSERVA</span><h2>{info.title}</h2></div><button onClick={refresh} disabled={busy}>{busy ? "Consultando…" : "Consultar servidor ↗"}</button></div>
      <p className="runtime-note">Datos reales de esta solicitud. En modo local aparecen valores de desarrollo; la página no consulta el estado del clúster.</p>
      <div className="stats"><article><span>ENTORNO</span><strong>{info.environment}</strong></article><article><span>VERSIÓN</span><strong>{info.version}</strong></article><article><span>NAMESPACE</span><strong>{info.namespace}</strong></article><article><span>CONSULTAS ADICIONALES</span><strong>{String(requests).padStart(2, "0")}</strong></article></div>
      <div className="terminal"><div className="terminal-head"><span><i/><i/><i/></span><span>GET /api/info</span></div><dl><div><dt>pod</dt><dd>{info.pod}</dd></div><div><dt>node</dt><dd>{info.node}</dd></div><div><dt>message</dt><dd>{info.message}</dd></div><div><dt>timestamp</dt><dd>{info.timestamp}</dd></div></dl></div>
      {error && <p role="alert" className="error">{error}</p>}
      <p className="footnote">El port-forward del Service se conecta a un Pod. Consultar varias veces no demuestra balanceo entre réplicas.</p>
    </section>
    <section className="layers"><div className="section-heading"><div><span className="eyebrow">02 / EXPLORA</span><h2>Las piezas del laboratorio.</h2></div><span className="muted">Selecciona una herramienta</span></div>
      <div className="layer-grid"><div className="layer-menu" role="tablist" aria-label="Herramientas">{layers.map((layer, i) => <button key={layer.name} role="tab" id={`tab-${i}`} aria-selected={active === i} aria-controls={`panel-${i}`} onClick={() => setActive(i)}><span>{layer.number}</span>{layer.name}<span>↗</span></button>)}</div><article className="layer-detail" role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`}><span className="eyebrow">{layers[active].label}</span><h3>{layers[active].name}</h3><p>{layers[active].text}</p><code>{layers[active].command}</code></article></div>
    </section>
    <section className="flow"><span className="eyebrow">03 / COMPRENDE</span><h2>Dos recorridos, un entorno.</h2><div className="flow-grid"><article><span>DESPLIEGUE</span><p>Código → Imagen Docker → Minikube</p><p>Terraform → API de Kubernetes → Recursos</p></article><article><span>SOLICITUD WEB</span><p>Navegador → localhost:3000 → port-forward</p><p>Pod seleccionado → Next.js → Respuesta</p></article></div></section>
    <footer><span>infra/lab — Proyecto académico reconstruido</span><span>Local · Reproducible · Declarativo</span></footer>
  </main>;
}
