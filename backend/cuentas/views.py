from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .serializers import InicioSesionSerializer, PerfilSerializer, RegistroSerializer, tokens_para


class RegistroView(APIView):
    """POST público: crea una cuenta de cliente y devuelve sus tokens."""

    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'cuentas'

    def post(self, request):
        serializer = RegistroSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        usuario = serializer.save()
        return Response({'usuario': PerfilSerializer(usuario).data, **tokens_para(usuario)},
                        status=status.HTTP_201_CREATED)


class InicioSesionView(APIView):
    """POST público: valida correo y contraseña y devuelve los tokens JWT."""

    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'cuentas'

    def post(self, request):
        serializer = InicioSesionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        usuario = serializer.validated_data['usuario']
        return Response({'usuario': PerfilSerializer(usuario).data, **tokens_para(usuario)})


class PerfilView(generics.RetrieveUpdateAPIView):
    """GET/PATCH privado: datos del cliente con sesión iniciada (solo el nombre se puede editar)."""

    serializer_class = PerfilSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ['get', 'patch']

    def get_object(self):
        return self.request.user

#Comentarios
#throttle 'cuentas': limita los intentos de registro e inicio de sesión (evita probar contraseñas a la fuerza).
#PerfilView: cada usuario solo puede ver y editar su propio perfil (get_object devuelve request.user).
