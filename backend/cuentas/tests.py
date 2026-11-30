"""Pruebas de caja blanca: app cuentas (inicio de sesión opcional con JWT)."""
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

Usuario = get_user_model()
REGISTRO = '/api/cuentas/registro/'
LOGIN = '/api/cuentas/login/'
PERFIL = '/api/cuentas/perfil/'
RENOVAR = '/api/cuentas/token/renovar/'
DATOS = {'nombre': 'Ana Pérez', 'correo': 'Ana@Example.com', 'contrasena': 'Bioproductos2026!'}


class CuentasTests(TestCase):
    def setUp(self):
        cache.clear()
        self.api = APIClient()

    def registrar(self, **cambios):
        return self.api.post(REGISTRO, {**DATOS, **cambios}, format='json')

    def test_cb30_registro_crea_cuenta_y_entrega_tokens(self):
        """CB-30: registro válido → 201, usuario con el correo en minúsculas y tokens JWT."""
        r = self.registrar()
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.data['usuario']['correo'], 'ana@example.com')
        self.assertIn('access', r.data)
        self.assertIn('refresh', r.data)
        usuario = Usuario.objects.get()
        self.assertEqual(usuario.username, 'ana@example.com')
        self.assertNotEqual(usuario.password, DATOS['contrasena'])  # guardada con hash
        self.assertNotIn('contrasena', r.data['usuario'])

    def test_cb31_registro_rechaza_correo_repetido_y_contrasena_debil(self):
        """CB-31: correo ya usado (sin importar mayúsculas) y contraseña común → 400."""
        self.registrar()
        self.assertIn('correo', self.registrar(correo='ana@example.com').data)
        r = self.registrar(correo='otra@example.com', contrasena='password')
        self.assertEqual(r.status_code, 400)
        self.assertEqual(Usuario.objects.count(), 1)

    def test_cb32_login_correcto_e_incorrecto(self):
        """CB-32: login con correo y contraseña → tokens; datos erróneos → 400 con mensaje genérico."""
        self.registrar()
        ok = self.api.post(LOGIN, {'correo': 'ANA@example.com', 'contrasena': DATOS['contrasena']}, format='json')
        self.assertEqual(ok.status_code, 200)
        self.assertIn('access', ok.data)
        malo = self.api.post(LOGIN, {'correo': 'ana@example.com', 'contrasena': 'otra-cosa'}, format='json')
        self.assertEqual(malo.status_code, 400)
        self.assertIn('Correo o contraseña incorrectos.', str(malo.data))

    def test_cb33_perfil_exige_token(self):
        """CB-33: perfil sin token o con token inválido → 401; con token → datos propios."""
        access = self.registrar().data['access']
        self.assertEqual(self.api.get(PERFIL).status_code, 401)
        self.api.credentials(HTTP_AUTHORIZATION='Bearer token-falso')
        self.assertEqual(self.api.get(PERFIL).status_code, 401)
        self.api.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        r = self.api.get(PERFIL)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data['nombre'], 'Ana Pérez')

    def test_cb34_perfil_solo_permite_cambiar_el_nombre(self):
        """CB-34: PATCH cambia el nombre; el correo es de solo lectura."""
        access = self.registrar().data['access']
        self.api.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        r = self.api.patch(PERFIL, {'nombre': 'Ana P.', 'correo': 'hack@example.com'}, format='json')
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data['nombre'], 'Ana P.')
        self.assertEqual(r.data['correo'], 'ana@example.com')

    def test_cb35_renovar_token(self):
        """CB-35: el refresh entrega un access nuevo."""
        refresh = self.registrar().data['refresh']
        r = self.api.post(RENOVAR, {'refresh': refresh}, format='json')
        self.assertEqual(r.status_code, 200)
        self.assertIn('access', r.data)

    def test_cb36_token_vencido_no_bloquea_rutas_publicas(self):
        """CB-36: JWTOpcional. Con un token inválido, el formulario público igual se envía (201)."""
        self.api.credentials(HTTP_AUTHORIZATION='Bearer token-vencido')
        r = self.api.post('/api/contacto/consultas/', {
            'nombre': 'Visitante', 'correo': 'v@example.com', 'tema': 'general',
            'mensaje': 'Hola, quiero conocer los productos.',
        }, format='json')
        self.assertEqual(r.status_code, 201)

    @mock.patch('tienda.views.consultar')
    def test_cb37_checkout_envia_el_correo_del_cliente(self, consultar):
        """CB-37: con sesión, Shopify recibe el correo del cliente; sin sesión, solo el país."""
        consultar.return_value = {'cartCreate': {'cart': {'id': 'gid://shopify/Cart/x', 'checkoutUrl': 'u'},
                                                 'userErrors': []}}
        carrito = {'lineas': [{'variante_id': 'gid://shopify/ProductVariant/1', 'cantidad': 1}]}
        self.api.post('/api/tienda/checkout/', carrito, format='json')
        self.assertEqual(consultar.call_args.args[1]['comprador'], {'countryCode': 'CL'})
        access = self.registrar().data['access']
        self.api.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        self.api.post('/api/tienda/checkout/', carrito, format='json')
        self.assertEqual(consultar.call_args.args[1]['comprador'],
                         {'countryCode': 'CL', 'email': 'ana@example.com'})
