"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import axios from "axios"
import Swal from "sweetalert2"
import {
  iniciarSesion,
  inicioSesionSchema,
  mensajeDeError,
  registrarCuenta,
  registroSchema,
} from "@lib/api/cuentas"
import { cerrarSesion, useSesion } from "@lib/util/sesion"
import contactStyles from "./contact-page.module.css"
import styles from "./account-page.module.css"

const swalColores = { confirmButtonColor: "#1b563c" } // --dk2-forest

const texto = (valor: FormDataEntryValue | null) =>
  typeof valor === "string" ? valor : ""

type Modo = "ingresar" | "registrar"

export default function AccountPage() {
  const { sesion, lista } = useSesion()
  const [modo, setModo] = useState<Modo>("ingresar")
  const [enviando, setEnviando] = useState(false)

  async function avisar(
    icon: "warning" | "error",
    title: string,
    text: string,
  ) {
    await Swal.fire({
      ...swalColores,
      icon,
      title,
      text,
      confirmButtonText: "Entendido",
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const valores = {
      nombre: texto(data.get("nombre")),
      correo: texto(data.get("correo")),
      contrasena: texto(data.get("contrasena")),
    }
    const resultado =
      modo === "registrar"
        ? registroSchema.safeParse(valores)
        : inicioSesionSchema.safeParse(valores)
    if (!resultado.success) {
      await avisar(
        "warning",
        "Revisa los datos",
        resultado.error.issues[0]?.message ?? "",
      )
      return
    }

    setEnviando(true)
    try {
      const nueva =
        modo === "registrar"
          ? await registrarCuenta(registroSchema.parse(valores))
          : await iniciarSesion(inicioSesionSchema.parse(valores))
      await Swal.fire({
        ...swalColores,
        icon: "success",
        title:
          modo === "registrar"
            ? `¡Bienvenida/o, ${nueva.usuario.nombre}!`
            : `Hola de nuevo, ${nueva.usuario.nombre}`,
        text: "Tus datos se completarán solos en los formularios y en el pago.",
        confirmButtonText: "Continuar",
      })
    } catch (error) {
      let mensaje =
        "No pudimos completar la solicitud. Inténtalo en unos minutos."
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 429)
          mensaje =
            "Hiciste varios intentos seguidos. Espera un minuto e inténtalo otra vez."
        else if (error.response?.status === 400)
          mensaje =
            mensajeDeError(error.response.data) ??
            "Revisa los datos ingresados."
        else if (!error.response)
          mensaje = "No pudimos conectar con el servidor. Revisa tu conexión."
      }
      await avisar(
        "error",
        modo === "registrar"
          ? "No se pudo crear la cuenta"
          : "No se pudo iniciar sesión",
        mensaje,
      )
    } finally {
      setEnviando(false)
    }
  }

  async function salir() {
    cerrarSesion()
    await Swal.fire({
      ...swalColores,
      icon: "success",
      title: "Sesión cerrada",
      text: "Puedes seguir comprando y escribiéndonos como visitante.",
      confirmButtonText: "Cerrar",
    })
  }

  return (
    <main id="contenido" className={`${contactStyles.page} ${styles.page}`}>
      <div className={styles.wrap}>
        <section className={styles.intro} aria-labelledby="cuenta-titulo">
          <p className={styles.eyebrow}>BIOPRODUCTOS DK · MI CUENTA</p>
          <h1 id="cuenta-titulo">
            {sesion ? (
              <>
                Hola, <span>{sesion.usuario.nombre.split(" ")[0]}.</span>
              </>
            ) : (
              <>
                Tu cuenta <span>DK.</span>
              </>
            )}
          </h1>
          <p className={styles.lead}>
            Con una cuenta, tus datos se completan solos al escribirnos y al
            pagar en el checkout seguro de Shopify.
          </p>
          <ul className={styles.benefits}>
            <li>Nombre y correo listos en Contacto, Empresas y Donaciones.</li>
            <li>
              Tu correo llega directo al pago, y el pedido queda asociado a él.
            </li>
            <li>Contraseña protegida: se guarda cifrada y nunca se muestra.</li>
          </ul>
          <p className={styles.optional}>
            La cuenta es opcional: también puedes comprar y escribirnos como
            visitante.
          </p>
        </section>

        <section className={contactStyles.form} aria-live="polite">
          {!lista ? (
            <p className={styles.lead}>Cargando…</p>
          ) : sesion ? (
            <>
              <div className={contactStyles.formHeading}>
                <p className={contactStyles.eyebrow}>SESIÓN INICIADA</p>
                <h2>Mi cuenta</h2>
              </div>
              <dl className={styles.profile}>
                <dt>Nombre</dt>
                <dd>{sesion.usuario.nombre}</dd>
                <dt>Correo</dt>
                <dd>{sesion.usuario.correo}</dd>
              </dl>
              <div className={styles.actions}>
                <Link className={contactStyles.submitButton} href="/productos">
                  Ir a productos <span aria-hidden="true">↗</span>
                </Link>
                <button
                  className={styles.secondary}
                  type="button"
                  onClick={salir}
                >
                  Cerrar sesión
                </button>
              </div>
            </>
          ) : (
            <>
              <div
                className={styles.tabs}
                role="tablist"
                aria-label="Tipo de acceso"
              >
                {(["ingresar", "registrar"] as const).map((opcion) => (
                  <button
                    key={opcion}
                    type="button"
                    role="tab"
                    aria-selected={modo === opcion}
                    className={`${styles.tab} ${modo === opcion ? styles.tabActive : ""}`}
                    onClick={() => setModo(opcion)}
                  >
                    {opcion === "ingresar" ? "Iniciar sesión" : "Crear cuenta"}
                  </button>
                ))}
              </div>
              <form onSubmit={handleSubmit} noValidate key={modo}>
                <div className={contactStyles.fields}>
                  {modo === "registrar" && (
                    <label
                      className={`${contactStyles.field} ${contactStyles.messageField}`}
                    >
                      <span>
                        Nombre <i>*</i>
                      </span>
                      <input
                        autoComplete="name"
                        maxLength={120}
                        name="nombre"
                        placeholder="Tu nombre"
                        required
                      />
                    </label>
                  )}
                  <label
                    className={`${contactStyles.field} ${contactStyles.messageField}`}
                  >
                    <span>
                      Correo electrónico <i>*</i>
                    </span>
                    <input
                      autoComplete="email"
                      maxLength={254}
                      name="correo"
                      placeholder="tu@correo.cl"
                      required
                      type="email"
                    />
                  </label>
                  <label
                    className={`${contactStyles.field} ${contactStyles.messageField}`}
                  >
                    <span>
                      Contraseña <i>*</i>
                    </span>
                    <input
                      autoComplete={
                        modo === "registrar"
                          ? "new-password"
                          : "current-password"
                      }
                      maxLength={128}
                      name="contrasena"
                      placeholder={
                        modo === "registrar"
                          ? "Mínimo 8 caracteres"
                          : "Tu contraseña"
                      }
                      required
                      type="password"
                    />
                  </label>
                </div>
                <div className={contactStyles.formBottom}>
                  <p>
                    {modo === "registrar"
                      ? "Usaremos tu correo solo para tu cuenta y tus pedidos."
                      : "¿No tienes cuenta? Elige “Crear cuenta”."}
                  </p>
                  <button
                    className={contactStyles.submitButton}
                    type="submit"
                    disabled={enviando}
                  >
                    {enviando
                      ? "Enviando…"
                      : modo === "registrar"
                        ? "Crear cuenta"
                        : "Iniciar sesión"}{" "}
                    <span aria-hidden="true">↗</span>
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </main>
  )
}
