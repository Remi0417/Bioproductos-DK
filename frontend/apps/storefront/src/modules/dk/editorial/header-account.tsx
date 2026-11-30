"use client"

import Link from "next/link"
import { useSesion } from "@lib/util/sesion"

/** Acceso a la cuenta en el encabezado: "Iniciar sesión" o "Mi cuenta" con la inicial. */
export default function HeaderAccount() {
  const { sesion } = useSesion()
  const nombre = sesion?.usuario.nombre.trim() ?? ""
  const etiqueta = sesion
    ? `Mi cuenta, ${nombre}`
    : "Iniciar sesión o crear cuenta"

  return (
    <Link
      href="/cuenta"
      className="dk2-cart-trigger dk2-account-link"
      aria-label={etiqueta}
      title={sesion ? "Mi cuenta" : "Iniciar sesión"}
      data-sesion={sesion ? "activa" : "visitante"}
    >
      {sesion ? (
        <span className="dk2-account-initial" aria-hidden="true">
          {nombre.charAt(0).toUpperCase() || "?"}
        </span>
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
        </svg>
      )}
    </Link>
  )
}
