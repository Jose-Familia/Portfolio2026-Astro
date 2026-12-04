export function runtimeInfo() {
  return {
    title: process.env.APP_TITLE || "Laboratorio IaC",
    environment: process.env.APP_ENV || "local",
    message: process.env.APP_MESSAGE || "Inicia el laboratorio para explorar la infraestructura.",
    version: process.env.APP_VERSION || "dev",
    pod: process.env.POD_NAME || "fuera-de-kubernetes",
    namespace: process.env.POD_NAMESPACE || "local",
    node: process.env.NODE_NAME || "local",
    timestamp: new Date().toISOString(),
  };
}
