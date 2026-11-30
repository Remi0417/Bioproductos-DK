import type { Metadata } from "next"
import AccountPage from "@modules/dk/editorial/account-page"

export const metadata: Metadata = {
  title: "Mi cuenta · BioProductos DK",
  description:
    "Inicia sesión o crea tu cuenta para completar tus datos automáticamente al escribirnos y al pagar.",
}

export default function Page() {
  return <AccountPage />
}
