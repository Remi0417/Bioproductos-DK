"""Autenticación JWT opcional.

Las rutas públicas (formularios, catálogo, checkout) aceptan visitantes sin
cuenta. Si el navegador envía un token vencido o inválido, en vez de responder
401 se trata como visitante; así una sesión vencida nunca impide comprar o
escribir. Las rutas privadas (perfil) siguen exigiendo IsAuthenticated.
"""
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError


class JWTOpcional(JWTAuthentication):
    def authenticate(self, request):
        try:
            return super().authenticate(request)
        except (InvalidToken, TokenError):
            return None
