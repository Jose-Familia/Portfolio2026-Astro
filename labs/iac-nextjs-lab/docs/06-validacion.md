# Registro de validación

Preparación: **3 de diciembre de 2026**, hora de Santo Domingo. Estas comprobaciones se realizaron sobre esta reconstrucción; no son resultados históricos del proyecto original.

## Resultados obtenidos

| Comprobación | Resultado | Alcance |
| --- | --- | --- |
| Instalación npm y lockfile | Correcto | Dependencias descargadas e instaladas |
| `npm test` | 4 pruebas aprobadas | Validación de parámetros, identidad de destino, huellas de entradas y presencia de recursos en el estado |
| `npm run build` | Correcto | Compilación de producción con Next.js 16.5.0 y Webpack |
| `npm run typecheck` | Correcto | Generación de tipos de rutas y TypeScript sin errores |
| Sintaxis de scripts Node | Correcto | `node --check` para automatización y smoke |
| Servidor standalone, modo local | Correcto | HTTP 200 en página, health, info y SVG |
| Variables de ejecución | Correcto | Otro arranque del mismo build recibió APP_ENV, APP_MESSAGE y APP_VERSION sin recompilar |
| Caché de `/api/info` | Correcto | Respuesta con `Cache-Control: no-store` |
| `terraform fmt -check -recursive` | Correcto | HCL parseable y con formato normalizado |
| `terraform init -backend=false` | Correcto | Proveedor Kubernetes 3.5.0 descargado y autenticado por Terraform |
| Lockfile multiplataforma | Correcto | Hashes obtenidos para Linux amd64, Windows amd64 y macOS amd64/arm64 |

Versiones usadas: Node.js 24.22.3, npm 11.19.1, Next.js 16.5.0, React/React DOM 19.3.1, TypeScript 5.9.3 y Terraform 1.14.0. Las dependencias completas se conservan en `package-lock.json`.

La prueba de variables usó el entorno explícito `verificacion-standalone`, versión `runtime-check` y un mensaje de comprobación. No inyectó valores para fingir un Pod real ni demuestra que se haya desplegado Kubernetes.

## Limitaciones de la comprobación local inicial

| Comprobación | Estado y motivo |
| --- | --- |
| `terraform validate` con esquema del proveedor | No completada: este entorno de preparación bloquea el socket Unix que el plugin necesita abrir; se observó `listen unix ... socket: operation not permitted` |
| `docker build` y ejecución del contenedor | Pendiente: no hay motor Docker disponible en este entorno |
| Arranque Minikube, carga de imagen y plan/apply real | Pendiente: requieren las herramientas y el motor local |
| Convergencia, escalado, recuperación y destroy | Resultados esperados documentados; pendientes de ejecutar contra un clúster real |
| Interacción visual de navegador | Verificada después de la preparación inicial: consulta al servidor, cambio de pestaña y respuesta JSON, con capturas reales en escritorio |
| Tamaño móvil | Pendiente de comprobación visual en un dispositivo o navegador con emulación móvil |

El servidor standalone probado utiliza los mismos archivos de aplicación que copia el Dockerfile. Eso verifica el artefacto de Next.js, pero no sustituye construir la imagen, probar su usuario o ejecutar las probes en Kubernetes.

`lab:plan` vuelve a ejecutar `terraform validate` en tu equipo y se detiene si falla. Sigue el README y conserva las salidas de las prácticas para cerrar la validación de extremo a extremo. No se incluyen kubeconfig, claves, estados, planes, node_modules ni imágenes compiladas en el repositorio.

## Publicación y evidencias posteriores

La ficha del portafolio utiliza capturas del mismo artefacto standalone, ejecutado en modo `local`. La procedencia está documentada en `public/images/projects/iac-nextjs-lab/CAPTURAS.md` del repositorio raíz. El workflow `IaC Lab integration` realiza una validación separada sobre un clúster desechable de GitHub Actions; su estado y diagnósticos se consultan en la ejecución correspondiente, sin asumir éxito por el mero hecho de que exista el workflow.

## Validación remota completada

El 3 de diciembre de 2026 se ejecutó el laboratorio completo en un runner desechable de GitHub Actions. La ejecución terminó con resultado **success**:

- Ejecución: https://github.com/Jose-Familia/Portfolio2026-Astro/actions/runs/47259067530
- Commit de aplicación verificado: `cdd87789a6b35a59a4b125092b505191301a8c47`.
- Instalación, cuatro pruebas del flujo, compilación y TypeScript: correctos.
- `terraform validate` con el proveedor real: correcto.
- Construcción de la imagen Docker, arranque Minikube y carga de la imagen: correctos.
- Plan y aplicación de los cuatro recursos: correctos.
- Segundo plan sin cambios: convergencia comprobada.
- Prueba HTTP con `EXPECT_ENV=minikube`: correcta, con datos reales del Pod, namespace y nodo.
- Destrucción de recursos y eliminación del clúster: correctas.

Esta comprobación remota complementa las limitaciones iniciales indicadas arriba. No valida el hardware particular del usuario ni sustituye las prácticas manuales de escalado, drift, recuperación y reversión. La comprobación visual móvil continúa pendiente.
