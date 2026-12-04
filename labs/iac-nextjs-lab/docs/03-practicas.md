# Prácticas y evidencias

Los comandos de inspección de esta guía usan los nombres predeterminados. Si cambiaste `profile` o `namespace`, adapta los comandos. Realiza las prácticas una a la vez; al terminar conserva las capturas y las salidas reales para tu informe.

## Práctica 1: observar el primer despliegue

Ejecuta el inicio rápido del README y consulta:

```powershell
kubectl --context=iac-next -n iac-lab get deploy,pods,svc
kubectl --context=iac-next -n iac-lab get configmap iac-next-web -o yaml
terraform -chdir=terraform state list
```

Resultado esperado: un Deployment con 2 réplicas listas, 2 Pods, un Service ClusterIP y 4 direcciones de recursos en Terraform. No cuentes ReplicaSets y Pods como recursos independientes del estado: Kubernetes los crea mediante sus controladores.

Evidencia: captura de la web mostrando `minikube`; salida de Pods; lista del estado. Explica la diferencia entre recurso declarado y objeto creado por un controlador.

## Práctica 2: convergencia

Sin editar archivos:

```powershell
npm run lab:plan
```

Resultado esperado: `No changes`. Si muestra cambios, identifica si hay una edición local, un cambio manual o una diferencia del entorno antes de aplicarlo. No se presupone que cualquier segundo plan carezca de cambios.

Pregunta: ¿por qué repetir el plan no crea otro namespace ni duplica el Service?

## Práctica 3: escalado declarativo

Cambia `replicas` de 2 a 3 en `lab.config.json`:

```powershell
npm run lab:plan
npm run lab:apply
kubectl --context=iac-next -n iac-lab get pods
```

Resultado esperado: 3 Pods listos, manteniendo el mismo Service. Si falta memoria, inspecciona eventos. No ejecutes `kubectl scale` en esta práctica: el objetivo es cambiar la intención en el código. Restaura después `replicas: 2` y repite plan/apply.

## Práctica 4: autorrecuperación

En PowerShell:

```powershell
kubectl --context=iac-next -n iac-lab get pods
$pod = kubectl --context=iac-next -n iac-lab get pods -l app.kubernetes.io/name=iac-next-web -o jsonpath='{.items[0].metadata.name}'
kubectl --context=iac-next -n iac-lab delete pod $pod
kubectl --context=iac-next -n iac-lab get pods --watch
```

En Bash, sustituye la asignación por:

```bash
pod=$(kubectl --context=iac-next -n iac-lab get pods -l app.kubernetes.io/name=iac-next-web -o jsonpath='{.items[0].metadata.name}')
kubectl --context=iac-next -n iac-lab delete pod "$pod"
```

Resultado esperado: el ReplicaSet crea un nuevo Pod con otro nombre para mantener las réplicas. No interviene Terraform para esa recuperación. Ctrl+C termina la observación. Si el port-forward apuntaba al Pod eliminado, vuelve a ejecutar `npm run lab:open`.

## Práctica 5: configuración sin recompilar

Cambia `message` en `lab.config.json`, por ejemplo a `Configuración actualizada durante la práctica 5`:

```powershell
npm run lab:plan
npm run lab:apply
```

Resultado esperado: actualización de ConfigMap y del template del Deployment por su checksum; Pods nuevos leen el mensaje. No se reconstruye la imagen. Abre otra vez el port-forward si terminó y consulta `/api/info`.

```powershell
$env:EXPECT_ENV = "minikube"
$env:EXPECT_MESSAGE = "Configuración actualizada durante la práctica 5"
npm run test:smoke
Remove-Item Env:EXPECT_ENV
Remove-Item Env:EXPECT_MESSAGE
```

Pregunta: ¿por qué actualizar solo un ConfigMap usado como variables de entorno no modifica el proceso de un Pod existente?

## Práctica 6: detectar drift

Mantén `replicas: 2` en el JSON y aplica ese valor. Después cambia manualmente la cantidad:

```powershell
kubectl --context=iac-next -n iac-lab scale deployment iac-next-web --replicas=1
npm run lab:plan
```

Resultado esperado: Terraform detecta la diferencia y propone volver de 1 a 2. Revisa y ejecuta `npm run lab:apply`. El comando manual se usa aquí deliberadamente para aprender drift; la configuración declarada vuelve a ser la referencia.

## Práctica 7: nueva versión y reversión declarativa

Antes de reconstruir, guarda la referencia actual en PowerShell:

```powershell
$previousImage = (Get-Content terraform/runtime.auto.tfvars.json | ConvertFrom-Json).image
```

Edita un texto en `components/dashboard.tsx` y ejecuta build → plan → apply. Observa el cambio de etiqueta y el rollout. La imagen anterior permanece cargada mientras no la elimines.

Para volver a la imagen anterior con Terraform:

```powershell
terraform -chdir=terraform plan "-var=image=$previousImage" "-var=app_version=rollback-demo" -out=rollback.tfplan
terraform -chdir=terraform apply rollback.tfplan
Remove-Item terraform/rollback.tfplan
```

Este ejercicio utiliza Terraform directamente: el plan con las variables `-var` tiene prioridad sobre el archivo generado. Antes de volver al flujo `npm`, **restaura el cambio de código y vuelve a construir**; así el código, la imagen y el archivo generado vuelven a representar la versión deseada. Si ejecutas `lab:plan` sin esa reconciliación, propondrá la imagen que figura en el archivo generado más reciente.

No confundas una reversión de imagen con una reversión completa de base de datos; este proyecto no tiene persistencia. Para una demostración más sencilla, restaura el código anterior y ejecuta build → plan → apply, sin utilizar variables manuales.

## Práctica 8: destrucción ordenada

Detén el port-forward, ejecuta `npm run lab:destroy` y confirma `yes`. Comprueba:

```powershell
terraform -chdir=terraform state list
kubectl --context=iac-next get namespace iac-lab
```

Resultado esperado: lista de estado vacía y namespace no encontrado. Por último ejecuta `npm run lab:delete`. La eliminación no afecta imágenes independientes de Docker que hayas construido en el host; puedes listarlas con `docker image ls iac-next-web` y borrar las que ya no uses por su etiqueta concreta.

## Registro sugerido

| Práctica | Evidencia real | Explicación que debes poder dar |
| --- | --- | --- |
| Despliegue | 4 recursos Terraform y Pods listos | Qué hace cada herramienta |
| Convergencia | Plan sin cambios | Relación entre código, API y estado |
| Escalado | Cambio de 2 a 3 réplicas | Estado deseado del Deployment |
| Recuperación | Nombre del Pod antes y después | Papel del ReplicaSet |
| Configuración | Mensaje e IDs nuevos | ConfigMap y checksum |
| Drift | Plan que restaura réplicas | Diferencia entre cambio manual y declarativo |
| Versión | Dos etiquetas y rollout | Artefacto de aplicación y despliegue |
| Limpieza | Estado vacío y perfil eliminado | Orden de eliminación |
