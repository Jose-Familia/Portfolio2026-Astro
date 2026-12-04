import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "IaC / Laboratorio de infraestructura",
  description: "Next.js, Docker, Minikube y Terraform en un laboratorio local reproducible.",
  icons: { icon: "/mark.svg" },
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
