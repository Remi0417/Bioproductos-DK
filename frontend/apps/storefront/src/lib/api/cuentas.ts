import { z } from "zod"
import { api } from "./client"
import { guardarSesion, type Sesion, type UsuarioSesion } from "../util/sesion"

// Validación en el navegador; Django vuelve a validar (incluidas las reglas de contraseña).
export const registroSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "Escribe tu nombre.")
    .max(120, "El nombre es demasiado largo."),
  correo: z
    .string()
    .trim()
    .email("Revisa tu correo electrónico.")
    .max(254, "El correo es demasiado largo."),
  contrasena: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(128, "La contraseña es demasiado larga."),
})

export const inicioSesionSchema = z.object({
  correo: z.string().trim().email("Revisa tu correo electrónico."),
  contrasena: z.string().min(1, "Escribe tu contraseña."),
})

export type RegistroInput = z.infer<typeof registroSchema>
export type InicioSesionInput = z.infer<typeof inicioSesionSchema>

type RespuestaSesion = {
  usuario: UsuarioSesion
  access: string
  refresh: string
}

function iniciar(datos: RespuestaSesion): Sesion {
  const sesion = {
    access: datos.access,
    refresh: datos.refresh,
    usuario: datos.usuario,
  }
  guardarSesion(sesion)
  return sesion
}

export async function registrarCuenta(datos: RegistroInput) {
  const respuesta = await api.post<RespuestaSesion>(
    "/api/cuentas/registro/",
    datos,
  )
  return iniciar(respuesta.data)
}

export async function iniciarSesion(datos: InicioSesionInput) {
  const respuesta = await api.post<RespuestaSesion>(
    "/api/cuentas/login/",
    datos,
  )
  return iniciar(respuesta.data)
}

export async function obtenerPerfil() {
  const respuesta = await api.get<UsuarioSesion>("/api/cuentas/perfil/")
  return respuesta.data
}

export async function actualizarNombre(nombre: string) {
  const respuesta = await api.patch<UsuarioSesion>("/api/cuentas/perfil/", {
    nombre,
  })
  return respuesta.data
}

/** Primer mensaje de error que devuelve Django (campo o general). */
export function mensajeDeError(data: unknown): string | null {
  if (!data || typeof data !== "object") return null
  for (const valor of Object.values(data as Record<string, unknown>)) {
    if (Array.isArray(valor) && typeof valor[0] === "string") return valor[0]
    if (typeof valor === "string") return valor
  }
  return null
}
