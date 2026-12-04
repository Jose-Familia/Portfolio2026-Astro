# IaC Next.js Lab

**Proyecto académico reconstruido a partir de tu descripción:** una aplicación Next.js empaquetada con Docker y desplegada en Kubernetes local con Minikube; Terraform declara sus recursos. No se dispone del código del proyecto original, así que esta implementación reproduce el enfoque y añade una guía de aprendizaje.

Autor de la reconstrucción del laboratorio: José René Familia Quintano · Ingeniería en Sistemas Computacionales · UNAPEC. Adaptar los datos de asignatura y docente antes de entregar como trabajo académico.

## Qué incluye

- Web en español con configuración de ejecución, nombre del Pod y nodo; explorador de las herramientas.
- API de salud y API de información, ambas dinámicas.
- Dockerfile por etapas, salida standalone y ejecución sin root.
- Terraform: Namespace, ConfigMap, Deployment con dos réplicas y Service ClusterIP.
- Probes, recursos de CPU/memoria y actualización progresiva.
- Comandos comunes para PowerShell, Linux y macOS mediante Node.js.
- Guía de instalación, arquitectura, prácticas, diagnóstico y guion para una exposición.

## Inicio rápido

En el repositorio del portafolio, entra primero en `labs/iac-nextjs-lab`. Este paquete tiene sus propias dependencias y se ejecuta por separado de Astro.

Requisitos instalados: **Node.js 24**, Docker con contenedores Linux, Minikube, kubectl y Terraform 1.6–1.x. Inicia Docker Desktop antes de comenzar. Reserva 2 CPU y 4 GB de memoria para el clúster; un equipo con al menos 8 GB totales es una referencia práctica, no una garantía para todos los equipos. Necesitas Internet para las primeras descargas.

Desde la carpeta descomprimida, ejecuta **una línea a la vez**:

```powershell
npm ci
npm run lab:doctor
npm run lab:up
npm run lab:build
npm run lab:plan
```

Revisa el plan: la primera vez debe proponer **4 recursos**. Continúa:

```powershell
npm run lab:apply
npm run lab:status
npm run lab:open
```

Abre **http://127.0.0.1:3000**. Deja la terminal de `lab:open` abierta. `lab:apply` aplica el archivo de plan que acabas de revisar, sin otra pregunta de Terraform; ejecutar ese comando es la decisión de aplicarlo. Si cambias las entradas, el script exige generar otro plan.

En otra terminal puedes verificar las rutas:

```powershell
$env:EXPECT_ENV = "minikube"
npm run test:smoke
Remove-Item Env:EXPECT_ENV
```

En Bash: `EXPECT_ENV=minikube npm run test:smoke`.

## Solo la aplicación, sin Kubernetes

```powershell
npm ci
npm run dev
```

Abre http://localhost:3000. El entorno se mostrará como `local`. Esto comprueba la aplicación, **no el despliegue IaC**. `npm run build` y `npm start` permiten probar la compilación de producción.

## Arquitectura y alcance

```mermaid
flowchart TD
  Source["Código Next.js"] --> Build["Docker build"]
  Build --> Image["Imagen local etiquetada"]
  Image --> Load["Minikube image load"]
  TF["Terraform"] --> API["API de Kubernetes"]
  API --> NS["Namespace iac-lab"]
  NS --> Config["ConfigMap"]
  NS --> Deploy["Deployment: 2 réplicas"]
  NS --> Svc["Service ClusterIP"]
  Load --> Deploy
  Config --> Deploy
```

Minikube prepara el clúster con un comando explícito; Terraform administra los recursos **dentro** de ese clúster. La construcción y carga de imágenes también son pasos explícitos de la automatización. No se usan `null_resource` ni provisioners para simular la gestión declarativa de Minikube.

El acceso local usa `kubectl port-forward` hacia un Pod seleccionado por el Service. El Service proporciona una dirección estable dentro de Kubernetes. El port-forward no permite demostrar distribución de tráfico entre réplicas.

## Configuración y cambios

Edita `lab.config.json`. Para cambiar réplicas, título o mensaje:

```powershell
npm run lab:plan
npm run lab:apply
```

Para cambiar código de Next.js o el Dockerfile:

```powershell
npm run lab:build
npm run lab:plan
npm run lab:apply
```

Cada build genera una etiqueta única y la carga antes de proponer el despliegue. `imagePullPolicy: Never` hace que una imagen no cargada produzca un error visible, en lugar de intentar descargarla de un registro. La configuración genera un checksum que renueva los Pods cuando cambia el ConfigMap.

## Eliminar recursos

Detén `lab:open` con Ctrl+C. Después:

```powershell
npm run lab:destroy
npm run lab:delete
```

`destroy` solicita escribir `yes` y elimina los recursos Terraform del namespace, incluido su contenido. `delete` borra el perfil Minikube dedicado y se bloquea si el estado local aún contiene recursos gestionados. Para pausar y conservar el laboratorio: `npm run lab:stop`; para volver: `npm run lab:up` y `npm run lab:open`.

Conserva `terraform.tfstate` hasta completar `destroy`; no lo publiques. El estado es local y este laboratorio está pensado para una persona. No cambies `profile`, `namespace` ni la ruta del kubeconfig a mitad del ciclo; destruye y elimina primero el entorno anterior.

## Documentación

También puedes leer la [guía completa en PDF](docs/Guia_IaC_Nextjs_Docker_Minikube_Terraform.pdf).

| Archivo | Contenido |
| --- | --- |
| [docs/01-guia.md](docs/01-guia.md) | Instalación y ejecución detalladas, especialmente Windows |
| [docs/02-arquitectura.md](docs/02-arquitectura.md) | Responsabilidades, red, estado, decisiones y límites |
| [docs/03-practicas.md](docs/03-practicas.md) | Escalado, autorrecuperación, cambios, drift y versiones |
| [docs/04-diagnostico.md](docs/04-diagnostico.md) | Errores habituales y comandos de inspección |
| [docs/05-memoria-academica.md](docs/05-memoria-academica.md) | Objetivos, metodología, evaluación y exposición |
| [docs/06-validacion.md](docs/06-validacion.md) | Comprobaciones realmente ejecutadas y pendientes |
| [docs/07-fuentes.md](docs/07-fuentes.md) | Referencias oficiales |

La carpeta `terraform/` contiene la infraestructura; `app/` y `components/`, la aplicación; `scripts/`, la automatización; `tests/`, las pruebas de las protecciones del flujo local. No requiere una cuenta de nube ni un registro de imágenes.
