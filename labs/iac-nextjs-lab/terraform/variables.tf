variable "kubeconfig_path" {
  type        = string
  description = "Ruta al kubeconfig local. Generada por el script del laboratorio."
  default     = "~/.kube/config"
}

variable "kube_context" {
  type        = string
  description = "Contexto explícito del perfil Minikube. No usa current-context."
  default     = "iac-next"
}

variable "namespace" {
  type        = string
  default     = "iac-lab"
  description = "Namespace exclusivo del laboratorio."
  validation {
    condition     = length(var.namespace) <= 63 && can(regex("^[a-z][a-z0-9-]*[a-z0-9]$", var.namespace))
    error_message = "Usa un nombre DNS válido de 2 a 63 caracteres."
  }
}

variable "image" {
  type        = string
  description = "Imagen con etiqueta única, ya cargada en Minikube."
  validation {
    condition     = can(regex(":.+$", var.image)) && !endswith(var.image, ":latest")
    error_message = "La imagen necesita una etiqueta explícita diferente de latest."
  }
}

variable "replicas" {
  type        = number
  default     = 2
  description = "Réplicas deseadas. Varias réplicas en un nodo no equivalen a alta disponibilidad del clúster."
  validation {
    condition     = var.replicas >= 1 && var.replicas <= 5 && floor(var.replicas) == var.replicas
    error_message = "El laboratorio admite entre 1 y 5 réplicas enteras."
  }
}

variable "app_title" {
  type    = string
  default = "Laboratorio IaC"
}

variable "app_message" {
  type    = string
  default = "Desplegado con Terraform sobre Minikube"
}

variable "app_version" {
  type    = string
  default = "dev"
}
