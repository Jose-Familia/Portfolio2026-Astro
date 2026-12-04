# Guía de instalación y ejecución

## 1. Preparar Windows

Este recorrido está pensado para tu equipo con Windows y PowerShell. Instala las herramientas desde sus páginas oficiales o, si tienes winget, una línea a la vez:

```powershell
winget install --exact --id OpenJS.NodeJS.LTS
winget install --exact --id Docker.DockerDesktop
winget install --exact --id Kubernetes.minikube
winget install --exact --id Kubernetes.kubectl
winget install --exact --id Hashicorp.Terraform
```

Los identificadores dependen del catálogo de winget disponible. Si alguno no existe, utiliza la página oficial enlazada en `07-fuentes.md`. Verifica que Node sea de la rama 24; si el instalador LTS ya ofrece otra rama, instala Node 24 expresamente desde el archivo oficial de versiones o tu gestor de Node.

Docker Desktop requiere virtualización y, según su instalación, WSL 2. Sigue el asistente de Docker; reinicia si lo solicita. Abre Docker Desktop, utiliza el backend WSL 2 y **contenedores Linux**. Su motor debe estar disponible antes de usar Minikube. Las condiciones de licencia de Docker Desktop dependen del uso y la organización; revisa la información del proveedor si corresponde a tu caso.

Cierra y vuelve a abrir PowerShell después de instalar para actualizar PATH. No necesitas activar scripts `.ps1`: la automatización está escrita en Node.js. Evita mezclar herramientas de Windows con instalaciones internas de WSL; ejecuta todo en un mismo entorno. En WSL usa sus propias herramientas y la integración Docker para esa distribución.

En macOS y Linux instala los mismos cinco componentes desde las fuentes oficiales; los comandos `npm run lab:*` son iguales. El driver de Minikube usado aquí es Docker. En Linux, Docker debe poder ejecutarse con tu usuario habitual.

## 2. Abrir el proyecto

Descomprime el ZIP y abre una terminal en `iac-nextjs-lab`. Por ejemplo:

```powershell
Set-Location "$HOME\Documents\iac-nextjs-lab"
node --version
npm ci
npm run lab:doctor
```

La ruta es un ejemplo: usa donde hayas descomprimido el archivo. `npm ci` instala exactamente las versiones del lockfile; no borres `package-lock.json`. La primera ejecución necesita Internet. El doctor consulta versiones y el servidor Docker; no instala herramientas ni crea infraestructura.

## 3. Crear Kubernetes local

```powershell
npm run lab:up
```

El script lee `lab.config.json` y ejecuta el equivalente a:

```powershell
minikube start -p iac-next --driver=docker --keep-context --cpus=2 --memory=4096 --kubernetes-version=stable
minikube -p iac-next status
kubectl --context=iac-next get nodes
```

Minikube configura un contexto llamado `iac-next`, preservando tu contexto actual. Los comandos del laboratorio usan el contexto de forma explícita. La primera descarga puede tardar varios minutos.

`stable` selecciona la versión estable ofrecida por tu instalación de Minikube; **esa parte no está fijada bit a bit**. Para repetir una clase con una versión específica, consulta `kubectl --context=iac-next version`, copia `serverVersion.gitVersion` y configúrala en `kubernetesVersion` antes de crear un perfil nuevo. Registra también las versiones de Minikube, Docker, Terraform y kubectl. Cambiar un perfil existente puede requerir recrearlo.

## 4. Construir y cargar la imagen

```powershell
npm run lab:build
```

Secuencia: comprobar el perfil, generar una etiqueta de fecha más sufijo aleatorio, ejecutar `docker build`, cargarla con `minikube -p iac-next image load --daemon IMAGEN:ETIQUETA` y escribir las variables de ejecución. El archivo `terraform/runtime.auto.tfvars.json` se genera **solo después** de que termine la carga. No lo edites ni lo publiques.

La imagen utiliza tres etapas: instalar con `npm ci`, compilar, ejecutar el resultado standalone. Node inicia en `0.0.0.0:3000` como usuario `node` con UID 1000. Se copian también `public` y `.next/static`. El sistema de archivos conserva escritura porque Next.js puede necesitar caché en ejecución.

Para ensayar Docker sin Minikube, puedes construir una imagen independiente:

```powershell
docker build -t iac-next-web:manual .
docker run --rm --name iac-next-manual -p 127.0.0.1:3000:3000 iac-next-web:manual
```

Abre http://127.0.0.1:3000. Este contenedor mostrará entorno `local`, porque no recibió el ConfigMap ni las referencias de Kubernetes. Detén con Ctrl+C antes de usar el port-forward en el mismo puerto.

## 5. Revisar y aplicar Terraform

```powershell
npm run lab:plan
```

El comando actualiza las variables desde la configuración, inicializa el proveedor, revisa formato, valida y guarda el plan. El proveedor está fijado a `hashicorp/kubernetes` 3.5.0; `.terraform.lock.hcl` conserva sus hashes. El primer plan debe mostrar Namespace, ConfigMap, Deployment y Service.

```powershell
npm run lab:apply
```

Aplica **el plan guardado**; Terraform no muestra otra pregunta para planes guardados. El script comprueba que no cambió el código Terraform, sus variables, el lockfile ni la configuración y espera al rollout. Después elimina el plan para que la siguiente aplicación requiera una nueva revisión. Estos hashes evitan errores de uso; no son un mecanismo de firma ni control de acceso.

Terraform guarda `terraform/terraform.tfstate`: el vínculo entre código y recursos reales. Los planes, el estado y sus copias pueden contener información del entorno. El `.gitignore` los excluye. La carpeta `.terraform` es caché regenerable; el lockfile sí debe versionarse.

## 6. Acceso y comprobación

```powershell
npm run lab:status
npm run lab:open
```

Abre http://127.0.0.1:3000. La página debe mostrar `minikube`, namespace `iac-lab` y un Pod como `iac-next-web-...`. Pulsa **Consultar servidor**. La respuesta viene de `/api/info`; no es un monitor con acceso al API de Kubernetes ni afirma cuántas réplicas están listas.

En otra terminal:

```powershell
Invoke-RestMethod http://127.0.0.1:3000/api/health
Invoke-RestMethod http://127.0.0.1:3000/api/info
$env:EXPECT_ENV = "minikube"
npm run test:smoke
Remove-Item Env:EXPECT_ENV
```

Para otro puerto, edita `localPort` en el JSON y vuelve a abrir el túnel. Para el smoke, establece `$env:LAB_URL = "http://127.0.0.1:3001"`. En Bash: `LAB_URL=http://127.0.0.1:3001 EXPECT_ENV=minikube npm run test:smoke`.

## 7. Repetir, pausar y limpiar

- Misma aplicación y mismos recursos: `lab:plan` debe indicar que no hay cambios; el plan sigue ejecutándose contra el clúster real.
- Réplicas, título o mensaje: editar JSON → `lab:plan` → `lab:apply`.
- Código o imagen base: editar → `lab:build` → `lab:plan` → `lab:apply`.
- Pausa: `lab:stop`. Reanuda con `lab:up`. Vuelve a iniciar el port-forward.
- Eliminación: `lab:destroy`, confirmar `yes`; luego `lab:delete`.

El namespace es exclusivo del laboratorio: no guardes otros proyectos dentro. Su eliminación elimina también recursos que hayas creado manualmente ahí. Nunca borres antes el estado o el perfil de Minikube; primero permite que Terraform destruya sus recursos.
