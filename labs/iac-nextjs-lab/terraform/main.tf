locals {
  app_name = "iac-next-web"
  labels = {
    "app.kubernetes.io/name"       = local.app_name
    "app.kubernetes.io/part-of"    = "iac-lab"
    "app.kubernetes.io/managed-by" = "terraform"
  }
  app_config = {
    APP_TITLE   = var.app_title
    APP_ENV     = "minikube"
    APP_MESSAGE = var.app_message
    APP_VERSION = var.app_version
  }
}

resource "kubernetes_namespace_v1" "lab" {
  metadata {
    name   = var.namespace
    labels = local.labels
  }
}

resource "kubernetes_config_map_v1" "app" {
  metadata {
    name      = local.app_name
    namespace = kubernetes_namespace_v1.lab.metadata[0].name
    labels    = local.labels
  }
  data = local.app_config
}

resource "kubernetes_deployment_v1" "web" {
  metadata {
    name      = local.app_name
    namespace = kubernetes_namespace_v1.lab.metadata[0].name
    labels    = local.labels
  }
  wait_for_rollout = true
  spec {
    replicas                  = var.replicas
    revision_history_limit    = 3
    progress_deadline_seconds = 300
    selector {
      match_labels = { "app.kubernetes.io/name" = local.app_name }
    }
    strategy {
      type = "RollingUpdate"
      rolling_update {
        max_surge       = "1"
        max_unavailable = "0"
      }
    }
    template {
      metadata {
        labels = local.labels
        # Las variables de entorno de un ConfigMap no se refrescan en Pods ya creados.
        annotations = { "checksum/config" = sha256(jsonencode(kubernetes_config_map_v1.app.data)) }
      }
      spec {
        automount_service_account_token  = false
        termination_grace_period_seconds = 30
        security_context {
          run_as_non_root = true
          run_as_user     = 1000
          run_as_group    = 1000
          fs_group        = 1000
          seccomp_profile { type = "RuntimeDefault" }
        }
        container {
          name              = "web"
          image             = var.image
          image_pull_policy = "Never"
          port {
            name           = "http"
            container_port = 3000
          }
          env_from {
            config_map_ref { name = kubernetes_config_map_v1.app.metadata[0].name }
          }
          env {
            name = "POD_NAME"
            value_from {
              field_ref { field_path = "metadata.name" }
            }
          }
          env {
            name = "POD_NAMESPACE"
            value_from {
              field_ref { field_path = "metadata.namespace" }
            }
          }
          env {
            name = "NODE_NAME"
            value_from {
              field_ref { field_path = "spec.nodeName" }
            }
          }
          resources {
            requests = { cpu = "100m", memory = "128Mi" }
            limits   = { cpu = "500m", memory = "384Mi" }
          }
          startup_probe {
            http_get {
              path = "/api/health"
              port = "http"
            }
            period_seconds    = 2
            failure_threshold = 60
            timeout_seconds   = 2
          }
          readiness_probe {
            http_get {
              path = "/api/health"
              port = "http"
            }
            period_seconds    = 5
            failure_threshold = 3
            timeout_seconds   = 2
          }
          liveness_probe {
            http_get {
              path = "/api/health"
              port = "http"
            }
            period_seconds    = 10
            failure_threshold = 3
            timeout_seconds   = 2
          }
          security_context {
            allow_privilege_escalation = false
            capabilities { drop = ["ALL"] }
          }
        }
      }
    }
  }
  timeouts {
    create = "10m"
    update = "10m"
    delete = "5m"
  }
}

resource "kubernetes_service_v1" "web" {
  metadata {
    name      = local.app_name
    namespace = kubernetes_namespace_v1.lab.metadata[0].name
    labels    = local.labels
  }
  spec {
    type     = "ClusterIP"
    selector = { "app.kubernetes.io/name" = local.app_name }
    port {
      name        = "http"
      port        = 80
      target_port = "http"
    }
  }
}
