# Arquitectura y decisiones

## Responsabilidades

| Herramienta | Gestiona | No gestiona en esta implementación |
| --- | --- | --- |
| Next.js + TypeScript | Interfaz, renderizado de servidor y dos APIs HTTP | Clúster y conteo de réplicas |
| Docker | Construcción y ejecución de una imagen portable | Estado deseado de Kubernetes |
| Minikube | Creación de un Kubernetes local de un nodo | Provisión de nube |
| Terraform | Namespace, ConfigMap, Deployment y Service | Instalación de herramientas, clúster y build de la imagen |
| Node.js, `scripts/lab.mjs` | Orden de comandos y parámetros comunes para distintos sistemas | Reemplazar el estado o el grafo de Terraform |

## Tráfico de ejecución

```mermaid
flowchart TD
  Browser["Navegador"] --> Local["127.0.0.1:3000"]
  Local --> Forward["kubectl port-forward"]
  Forward --> Pod["Pod seleccionado por el Service"]
  Pod --> App["Next.js :3000"]
  App --> Health["GET /api/health"]
  App --> Info["GET /api/info"]
```

La selección `app.kubernetes.io/name=iac-next-web` une Service y Pods. Dentro del clúster, el Service ofrece puerto 80 y apunta al puerto nombrado `http`, que corresponde al 3000 del contenedor. Su DNS es `iac-next-web.iac-lab.svc.cluster.local` con la configuración predeterminada de Minikube. El Service no se publica en Internet. El port-forward se limita a loopback y termina cuando se cierra su proceso o desaparece el Pod elegido.

## Recursos declarativos

| Recurso | Propósito | Dependencias |
| --- | --- | --- |
| `kubernetes_namespace_v1.lab` | Aislar el ejercicio y su limpieza | Clúster accesible |
| `kubernetes_config_map_v1.app` | Título, entorno, mensaje y versión | Namespace |
| `kubernetes_deployment_v1.web` | Mantener el número deseado de Pods | Namespace y ConfigMap |
| `kubernetes_service_v1.web` | Dirección estable y selección de Pods | Namespace |

Terraform infiere dependencias a partir de referencias. Deployment y Service pueden crearse sin un orden artificial entre ellos. No se añade `depends_on` cuando una referencia ya expresa la relación.

El ConfigMap no almacena contraseñas. `POD_NAME`, `POD_NAMESPACE` y `NODE_NAME` usan Downward API; la aplicación no necesita un token para consultar Kubernetes. `/api/info` expone información técnica útil para este laboratorio local; no debería publicarse con esos datos en una aplicación de producción sin revisar el propósito de esa exposición.

## Ciclo del estado

1. El código HCL representa la intención.
2. `terraform plan` consulta el estado y la API, y propone cambios.
3. `terraform apply` ejecuta el plan y actualiza el estado local.
4. Un segundo plan sin cambios demuestra convergencia en ese momento.
5. `terraform destroy` elimina lo gestionado mientras el clúster existe.

Kubernetes mantiene continuamente los Pods declarados por el Deployment. Terraform **no ejecuta un bucle permanente**: detecta cambios cuando se vuelve a ejecutar. Si alguien escala manualmente, Kubernetes acepta ese nuevo valor; Terraform propondrá restaurar el valor declarado en el próximo plan.

## Configuración en ejecución

La página y las rutas exportan `dynamic = "force-dynamic"`; las variables se leen al atender solicitudes. No se usan `NEXT_PUBLIC_` para la configuración del clúster, porque esos valores suelen quedar incorporados en el cliente durante la compilación. El servidor devuelve solo los campos previstos, nunca el conjunto de `process.env`.

Las variables de entorno provenientes de un ConfigMap se fijan al iniciar un contenedor. La anotación `checksum/config` cambia cuando cambia el ConfigMap y produce un nuevo template de Pod: Kubernetes realiza el rollout. El checksum referencia los datos del recurso, estableciendo también su dependencia.

## Salud y actualizaciones

- Startup probe: permite hasta aproximadamente 120 segundos de intentos iniciales antes de reiniciar un contenedor que no arranca.
- Readiness probe: indica si el Pod debe recibir tráfico mediante el Service.
- Liveness probe: reinicia el contenedor si deja de responder repetidamente.
- Las tres utilizan `/api/health`, que comprueba que el proceso HTTP responde. No existe base de datos en este ejercicio y no se afirma validar dependencias externas.
- RollingUpdate permite un Pod adicional y cero indisponibles planificados; requiere recursos libres. No garantiza disponibilidad frente a la caída del único nodo.
- Requests: 100m CPU y 128Mi por Pod. Límites: 500m y 384Mi. Son valores de partida para esta aplicación mínima; deben medirse para una carga diferente.

## Decisiones y alternativas

| Decisión | Beneficio | Compromiso o alternativa |
| --- | --- | --- |
| Minikube con Docker | Sin cuenta de nube y rápido para una práctica | Un nodo; no replica la alta disponibilidad de una nube |
| Terraform para workloads | Enseña plan, estado, drift y dependencias | YAML con kubectl, Helm o GitOps son alternativas habituales |
| Clúster fuera de Terraform | Bootstrap transparente, sin provisioners imperativos ocultos | No todo el ciclo de vida está bajo el estado de Terraform |
| Imagen local y política Never | Sin credenciales ni registro externo | Hay que cargar cada imagen en cada nodo donde se ejecute |
| Etiqueta única por build | Evita reutilizar una etiqueta almacenada en caché y fuerza rollout | El tag no es una firma ni un digest inmutable de registro |
| Service ClusterIP y port-forward | Acceso sencillo desde Windows, sin Ingress | La conexión se ata a un Pod y debe reabrirse tras ciertos rollouts |
| Estado local | Fácil de estudiar individualmente | Para equipo se requiere backend compartido y control de concurrencia |
| Node 24 y Next standalone | Misma rama de ejecución y artefacto reducido | La imagen base sigue dependiendo del tag, sin digest fijado |

La compilación usa Webpack explícitamente para mantener un recorrido de build sencillo. No se incorpora Tailwind, base de datos, Ingress o autenticación porque el objetivo del ejercicio es observar el flujo IaC con pocas piezas. Para producción se evaluarían registro con digest, CI/CD, backend remoto, TLS, observabilidad, políticas de red, permisos y múltiples nodos según los requisitos concretos.
