output "namespace" { value = kubernetes_namespace_v1.lab.metadata[0].name }
output "deployment" { value = kubernetes_deployment_v1.web.metadata[0].name }
output "service" { value = kubernetes_service_v1.web.metadata[0].name }
output "image" { value = var.image }
output "internal_url" {
  value = "http://${kubernetes_service_v1.web.metadata[0].name}.${var.namespace}.svc.cluster.local"
}
output "port_forward" {
  value = "kubectl --kubeconfig=\"${pathexpand(var.kubeconfig_path)}\" --context=${var.kube_context} -n ${var.namespace} port-forward service/${local.app_name} 3000:80 --address=127.0.0.1"
}
