import { useEffect, useState, type RefObject } from "react"

/** Sesión del cliente (opcional): tokens JWT de Django y datos básicos. */
export type UsuarioSesion = { nombre: string; correo: string; creada?: string }
export type Sesion = { access: string; refresh: string; usuario: UsuarioSesion }

export const SESION_STORAGE_KEY = "dk-sesion-v1"
export const SESION_EVENT = "dk-sesion-cambio"

export function leerSesion(): Sesion | null {
  try {
    const valor = JSON.parse(
      window.localStorage.getItem(SESION_STORAGE_KEY) ?? "null",
    ) as Partial<Sesion> | null
    if (
      valor &&
      typeof valor.access === "string" &&
      typeof valor.refresh === "string" &&
      valor.usuario &&
      typeof valor.usuario.nombre === "string" &&
      typeof valor.usuario.correo === "string"
    )
      return valor as Sesion
  } catch {
    // Sin almacenamiento o datos dañados: se trata como visitante.
  }
  return null
}

export function guardarSesion(sesion: Sesion) {
  try {
    window.localStorage.setItem(SESION_STORAGE_KEY, JSON.stringify(sesion))
  } catch {
    // Sin almacenamiento disponible: la sesión dura solo esta página.
  }
  window.dispatchEvent(new Event(SESION_EVENT))
}

export function cerrarSesion() {
  try {
    window.localStorage.removeItem(SESION_STORAGE_KEY)
  } catch {
    // Nada que limpiar.
  }
  window.dispatchEvent(new Event(SESION_EVENT))
}

/** Sesión actual; se actualiza al iniciar o cerrar sesión (también en otras pestañas). */
export function useSesion() {
  const [sesion, setSesion] = useState<Sesion | null>(null)
  const [lista, setLista] = useState(false)
  useEffect(() => {
    const sincronizar = () => setSesion(leerSesion())
    sincronizar()
    setLista(true)
    window.addEventListener(SESION_EVENT, sincronizar)
    window.addEventListener("storage", sincronizar)
    return () => {
      window.removeEventListener(SESION_EVENT, sincronizar)
      window.removeEventListener("storage", sincronizar)
    }
  }, [])
  return { sesion, lista }
}

/**
 * Con sesión iniciada, completa nombre y correo de un formulario si están vacíos
 * (también después de enviarlo, cuando el formulario se reinicia).
 */
export function useRellenarConSesion(
  formRef: RefObject<HTMLFormElement | null>,
  campos: { nombre: string; correo: string },
) {
  const { sesion } = useSesion()
  useEffect(() => {
    const form = formRef.current
    if (!form || !sesion) return
    const rellenar = () => {
      const valores = {
        [campos.nombre]: sesion.usuario.nombre,
        [campos.correo]: sesion.usuario.correo,
      }
      for (const [nombre, valor] of Object.entries(valores)) {
        const input = form.elements.namedItem(nombre)
        if (input instanceof HTMLInputElement && !input.value)
          input.value = valor
      }
    }
    rellenar()
    const alReiniciar = () => window.setTimeout(rellenar, 0)
    form.addEventListener("reset", alReiniciar)
    return () => form.removeEventListener("reset", alReiniciar)
  }, [formRef, sesion, campos.nombre, campos.correo])
}
