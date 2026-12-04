# Memoria del proyecto académico

## Datos de referencia

- Institución: Universidad APEC, UNAPEC.
- Carrera: Ingeniería en Sistemas Computacionales.
- Estudiante: José René Familia Quintano.
- Proyecto: Automatización de un entorno web mediante Infraestructura como Código.
- Tecnologías: Next.js, TypeScript, Docker, Kubernetes, Minikube y Terraform.
- Asignatura, docente, sección y fecha de entrega: completar con los datos reales del trabajo.

Esta es una reconstrucción nueva basada en el recuerdo del proyecto. No constituye una recuperación del repositorio original ni evidencia de una entrega histórica.

## Introducción

Preparar manualmente un entorno de aplicación suele requerir instalar dependencias, configurar variables y crear recursos de ejecución. Cuando estos pasos no están documentados o se realizan de manera diferente, resulta difícil repetir el resultado. La Infraestructura como Código permite expresar parte del entorno mediante archivos declarativos y revisar sus modificaciones antes de aplicarlas.

Este proyecto combina una aplicación Next.js con un contenedor Docker, un clúster local de Kubernetes creado mediante Minikube y recursos administrados por Terraform. El objetivo es estudiar el recorrido desde el código de una aplicación hasta su ejecución en Pods, observando el estado deseado, la configuración y la recuperación de instancias.

## Planteamiento del problema

¿Cómo preparar y repetir un entorno web local, reduciendo las diferencias de configuración y permitiendo verificar qué recursos se crearán, modificarán o eliminarán?

La propuesta separa el artefacto de aplicación de los recursos del clúster y conserva el procedimiento en código y documentación. No elimina la necesidad de herramientas instaladas ni de recursos físicos disponibles.

## Objetivo general

Implementar un laboratorio local reproducible que despliegue una aplicación Next.js en Kubernetes utilizando Docker para el empaquetado, Minikube para el clúster y Terraform para la declaración de sus recursos.

## Objetivos específicos

1. Construir una aplicación con endpoints de salud e información del entorno.
2. Crear una imagen Docker mediante un proceso por etapas y ejecutarla sin root.
3. Preparar un clúster Minikube aislado para el ejercicio.
4. Declarar Namespace, ConfigMap, Deployment y Service en Terraform.
5. Verificar plan, aplicación, convergencia, escalado y drift.
6. Documentar la observación de errores y la eliminación ordenada.

## Fundamentos

**IaC:** expresar infraestructura mediante archivos versionables y un proceso automatizado. Terraform compara configuración, estado y recursos reales para construir un plan.

**Contenedor:** proceso aislado ejecutado a partir de una imagen que incluye la aplicación y sus dependencias de ejecución. Un contenedor no es por sí mismo una máquina virtual.

**Kubernetes:** sistema que coordina workloads declarados. Un Deployment mantiene réplicas mediante ReplicaSets; un Pod es la unidad básica que ejecuta contenedores.

**Minikube:** herramienta para ejecutar Kubernetes localmente. En este laboratorio usa Docker como driver y un nodo.

**Service y ConfigMap:** el primero permite descubrir y dirigir tráfico a Pods por etiquetas; el segundo contiene configuración no secreta.

## Metodología

Se utiliza una implementación incremental: aplicación → contenedor → clúster → recursos declarativos → validación. El clúster se crea fuera del estado Terraform; el script deja ese límite explícito. Se fijan dependencias npm mediante lockfile y la versión del proveedor mediante una restricción exacta. Las versiones de herramientas y del clúster deben registrarse para repetir el ambiente con mayor precisión.

La validación combina comprobaciones automatizadas de código y HTTP con prácticas sobre el clúster. El documento `06-validacion.md` distingue lo ejecutado durante la preparación de lo que aún debe comprobarse en el equipo de ejecución. Los resultados esperados de las prácticas no deben presentarse como resultados obtenidos sin ejecutarlas.

## Criterios de aceptación

| Criterio | Cómo verificar | Condición de aceptación |
| --- | --- | --- |
| Aplicación compilable | `npm run build` | Código de salida 0 |
| Integridad de tipos | `npm run typecheck` | Sin errores |
| Protecciones del flujo | `npm test` | Todas las pruebas pasan |
| Terraform válido | `terraform fmt -check` y `validate` | Sin errores |
| Despliegue | `lab:status` | Réplicas listas según configuración |
| API saludable | `/api/health` | HTTP 200 y `status=ok` |
| Entorno correcto | `/api/info` | `minikube`, Pod y namespace reales |
| Convergencia | Segundo plan sin cambios | `No changes` si no hubo otras modificaciones |
| Recuperación | Eliminar un Pod | Se crea un reemplazo |
| Configuración dinámica | Cambiar mensaje, plan y apply | Mensaje nuevo en Pods renovados |
| Limpieza | Destroy y verificación | Estado vacío y namespace ausente |

## Guion para exposición de 5 a 7 minutos

1. **Problema y objetivo, 45 segundos.** Explicar la dificultad de repetir configuraciones manuales y el objetivo del laboratorio.
2. **Arquitectura, 60 segundos.** Separar aplicación, imagen, clúster y recursos declarados. Aclarar que Terraform no construye la imagen ni crea Minikube aquí.
3. **Código de infraestructura, 60 segundos.** Mostrar Deployment, número de réplicas, ConfigMap y Service. Explicar las referencias entre recursos.
4. **Demostración, 90 segundos.** Mostrar estado de Pods, abrir la web y consultar información. Cambiar el mensaje o escalar de 2 a 3, revisar el plan y aplicar.
5. **Recuperación, 45 segundos.** Eliminar un Pod y observar su reemplazo. Identificar a Kubernetes como responsable.
6. **Conclusiones y límites, 45 segundos.** Explicar convergencia, drift, orden de destrucción y diferencia entre un laboratorio de un nodo y producción.

Para exponer sin depender de descargas, instala herramientas y construye la imagen con anticipación. Conserva capturas propias como respaldo, indicando cuándo fueron tomadas. No presentes datos simulados como un clúster ejecutándose.

## Texto para el portafolio

> Laboratorio de Infraestructura como Código para desplegar una aplicación Next.js en Kubernetes local con Minikube. Empaquetado con Docker y definición de Namespace, ConfigMap, Deployment y Service mediante Terraform. Incluye probes de salud, actualización progresiva y prácticas documentadas de escalado, recuperación de Pods y detección de drift.

Úsalo cuando hayas ejecutado y comprendido el laboratorio. Evita afirmar que se desplegó en AWS, que es infraestructura de producción o que ofrece alta disponibilidad entre nodos: esos aspectos no forman parte de esta implementación.
