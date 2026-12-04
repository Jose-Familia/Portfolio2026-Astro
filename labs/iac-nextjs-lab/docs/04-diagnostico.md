# Diagnóstico

Primero ejecuta `npm run lab:doctor`. Después revisa el punto exacto que falló. Las inspecciones siguientes asumen el perfil `iac-next` y namespace `iac-lab`.

| Síntoma | Causa probable | Comprobación o solución |
| --- | --- | --- |
| `docker` no se reconoce | PATH o instalación | Reabrir terminal y comprobar `docker version` |
| Docker muestra cliente pero falla servidor | Motor detenido o modo incorrecto | Abrir Docker Desktop y usar contenedores Linux |
| Minikube rechaza memoria o CPU | Recursos insuficientes | Revisar asignación Docker y `lab.config.json`; detener cargas ajenas |
| `context ... does not exist` | Perfil no creado o kubeconfig distinto | `npm run lab:up`; `kubectl config get-contexts` |
| Error TLS o conexión rechazada | Perfil detenido, recreado o configuración antigua | `minikube -p iac-next status`; `minikube -p iac-next update-context` |
| `ErrImageNeverPull` | Imagen no cargada o etiqueta diferente | `minikube -p iac-next image ls`; repetir `lab:build`, plan y apply |
| Pod `Pending` | Scheduling sin recursos | `kubectl describe pod` y eventos |
| `OOMKilled` | Límite de memoria insuficiente | Inspeccionar estado, medir carga y ajustar `resources` en HCL |
| `CrashLoopBackOff` | Proceso falla o probe no responde | Logs actuales y `--previous`; revisar `/api/health` |
| Rollout tarda y falla | Imagen, probes o recursos | Inspeccionar Pods y eventos antes de reconstruir |
| Mensaje antiguo | Pods sin renovación o despliegue sin aplicar | Revisar ConfigMap, anotación y rollout |
| `address already in use` | Puerto 3000 ocupado | Detener `npm run dev` o contenedor manual; cambiar `localPort` |
| Port-forward se cierra | Pod reemplazado, clúster detenido o terminal cerrada | Ejecutar `lab:open` otra vez |
| Terraform pide `image` | No existe archivo generado | Ejecutar `lab:build` |
| Plan caducado o cambió configuración | Se modificaron entradas o estado | Ejecutar de nuevo plan y revisar antes de aplicar |
| Error descargando dependencias | Red, proxy o registro inaccesible | Revisar conectividad con npm, registro Docker y HashiCorp |

## Inspección del clúster

```powershell
minikube -p iac-next status
kubectl --context=iac-next get nodes -o wide
kubectl --context=iac-next -n iac-lab get pods -o wide
kubectl --context=iac-next -n iac-lab get events --sort-by=.metadata.creationTimestamp
kubectl --context=iac-next -n iac-lab describe deployment iac-next-web
kubectl --context=iac-next -n iac-lab logs -l app.kubernetes.io/name=iac-next-web --all-containers=true --prefix=true --tail=100
```

Para un Pod concreto, sustituye `NOMBRE_DEL_POD` por el nombre real:

```powershell
kubectl --context=iac-next -n iac-lab describe pod NOMBRE_DEL_POD
kubectl --context=iac-next -n iac-lab logs NOMBRE_DEL_POD --previous
```

`--previous` solo tiene sentido si hubo una instancia anterior del contenedor. No reinicies de inmediato: conserva el motivo, los eventos y los logs para saber qué ocurrió.

## Inspección de red

```powershell
kubectl --context=iac-next -n iac-lab get service iac-next-web -o yaml
kubectl --context=iac-next -n iac-lab get endpointslice -l kubernetes.io/service-name=iac-next-web
kubectl --context=iac-next -n iac-lab port-forward service/iac-next-web 3001:80 --address=127.0.0.1
```

Si hay Pods pero no endpoints listos, revisa readiness y que las etiquetas coincidan. Prueba http://127.0.0.1:3001/api/health con el último comando abierto.

## Si el estado local o el perfil se perdió

Este laboratorio usa un backend local. Si borras `terraform.tfstate` mientras aún existen recursos, Terraform pierde su relación con ellos. No ejecutes un apply esperando que los adopte automáticamente. Recupera una copia válida o importa cada recurso siguiendo la documentación del proveedor. Mantén el mismo contexto y namespace al recuperar.

Si eliminaste el perfil antes de `destroy`, su API ya no existe. Recrearlo con el mismo nombre crea **otro clúster**, no restaura el anterior. Guarda el estado para diagnosticar y decide una recuperación coherente; no elimines archivos ni retires direcciones del estado sin comprobar qué recursos siguen existiendo. En una práctica desechable, después de verificar que el perfil anterior y todos sus recursos desaparecieron, puedes archivar el estado y comenzar un ciclo nuevo.

El bloqueo del comando `lab:delete` usa el estado local disponible. Si ese archivo falta o fue alterado, no puede probar que no existan recursos. Por eso el perfil está dedicado y el orden documentado siempre es destroy → delete.
