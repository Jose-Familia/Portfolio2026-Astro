# Procedencia de las capturas

Capturadas el 3 de diciembre de 2026, hora de Santo Domingo, desde la aplicación Next.js real compilada con `npm run build` y ejecutada mediante su servidor standalone. El navegador accedió a la vista previa del artefacto de producción. Las imágenes no contienen montajes ni datos fabricados de Kubernetes.

| Archivo | Evidencia |
| --- | --- |
| `dashboard.jpg` | Panel de la aplicación después de consultar el servidor; el contador muestra una consulta adicional |
| `overview.jpg` | Página completa con datos de ejecución, herramientas y recorridos del laboratorio |
| `terraform-explorer.jpg` | Selección real de la pestaña Terraform, su explicación y comando de planificación |
| `api-info.jpg` | Respuesta real de `/api/info`, con formato JSON del navegador |
| `integration.jpg` | Resumen real de la ejecución exitosa de GitHub Actions que construyó, desplegó y verificó el laboratorio sobre Minikube |

El entorno es `local`, el Pod se identifica como `fuera-de-kubernetes` y no se declara que estas capturas provengan de un despliegue Minikube. El workflow `IaC Lab integration` comprueba el despliegue por separado y conserva diagnósticos del clúster como artifacts de Actions.

La captura `integration.jpg` corresponde a https://github.com/Jose-Familia/Portfolio2026-Astro/actions/runs/47259067530, commit `cdd87789a6b35a59a4b125092b505191301a8c47`. Ese workflow terminó correctamente, incluyendo validación del proveedor, despliegue, convergencia, prueba HTTP y limpieza.
