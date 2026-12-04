# Procedencia de las capturas

Capturadas el 3 de diciembre de 2026, hora de Santo Domingo, desde la aplicación Next.js real compilada con `npm run build` y ejecutada mediante su servidor standalone. El navegador accedió a la vista previa del artefacto de producción. Las imágenes no contienen montajes ni datos fabricados de Kubernetes.

| Archivo | Evidencia |
| --- | --- |
| `dashboard.jpg` | Panel de la aplicación después de consultar el servidor; el contador muestra una consulta adicional |
| `overview.jpg` | Página completa con datos de ejecución, herramientas y recorridos del laboratorio |
| `terraform-explorer.jpg` | Selección real de la pestaña Terraform, su explicación y comando de planificación |
| `api-info.jpg` | Respuesta real de `/api/info`, con formato JSON del navegador |

El entorno es `local`, el Pod se identifica como `fuera-de-kubernetes` y no se declara que estas capturas provengan de un despliegue Minikube. El workflow `IaC Lab integration` comprueba el despliegue por separado y conserva diagnósticos del clúster como artifacts de Actions.
