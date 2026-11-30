import axios, { type InternalAxiosRequestConfig } from "axios"
import { cerrarSesion, guardarSesion, leerSesion } from "../util/sesion"

// Cliente para la API de Django (biobackend)
export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001",
  timeout: 10000,
  headers: { "Content-Type": "application/json" },
})

// Con sesión iniciada se envía el token JWT. Django lo usa para identificar al
// cliente (por ejemplo, para el checkout); si está vencido, igual atiende como visitante.
api.interceptors.request.use((config) => {
  if (typeof window === "undefined") return config
  const sesion = leerSesion()
  if (sesion && !config.url?.includes("/api/cuentas/token/")) {
    config.headers.Authorization = `Bearer ${sesion.access}`
  }
  return config
})

// Si una ruta privada responde 401, se renueva el token una vez y se reintenta.
api.interceptors.response.use(undefined, async (error) => {
  const original = error.config as
    (InternalAxiosRequestConfig & { _reintento?: boolean }) | undefined
  const sesion = typeof window === "undefined" ? null : leerSesion()
  if (
    error.response?.status !== 401 ||
    !original ||
    original._reintento ||
    !sesion
  )
    throw error
  original._reintento = true
  try {
    const { data } = await api.post<{ access: string }>(
      "/api/cuentas/token/renovar/",
      {
        refresh: sesion.refresh,
      },
    )
    guardarSesion({ ...sesion, access: data.access })
    return api(original)
  } catch {
    cerrarSesion() // El refresh también venció: hay que volver a iniciar sesión.
    throw error
  }
})
