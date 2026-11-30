from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import InicioSesionView, PerfilView, RegistroView

urlpatterns = [
    path('registro/', RegistroView.as_view(), name='cuenta-registro'),
    path('login/', InicioSesionView.as_view(), name='cuenta-login'),
    path('token/renovar/', TokenRefreshView.as_view(), name='cuenta-token-renovar'),
    path('perfil/', PerfilView.as_view(), name='cuenta-perfil'),
]
