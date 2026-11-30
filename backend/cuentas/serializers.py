from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.tokens import RefreshToken

Usuario = get_user_model()


def tokens_para(usuario):
    """Par de tokens JWT: access (corto) para las llamadas y refresh (largo) para renovarlo."""
    refresh = RefreshToken.for_user(usuario)
    return {'access': str(refresh.access_token), 'refresh': str(refresh)}


class PerfilSerializer(serializers.ModelSerializer):
    nombre = serializers.CharField(source='first_name')
    # read_only directo: read_only_fields no aplica a campos declarados a mano.
    correo = serializers.EmailField(source='email', read_only=True)
    creada = serializers.DateTimeField(source='date_joined', read_only=True)

    class Meta:
        model = Usuario
        fields = ['nombre', 'correo', 'creada']


class RegistroSerializer(serializers.Serializer):
    nombre = serializers.CharField(max_length=120, trim_whitespace=True)
    correo = serializers.EmailField(max_length=254)
    contrasena = serializers.CharField(write_only=True, min_length=8, max_length=128,
                                       style={'input_type': 'password'})

    def validate_correo(self, value):
        correo = value.strip().lower()
        if Usuario.objects.filter(username=correo).exists():
            raise serializers.ValidationError('Ya existe una cuenta con este correo.')
        return correo

    def validate(self, data):
        # Usa los validadores de AUTH_PASSWORD_VALIDATORS (largo mínimo, contraseñas comunes, etc.).
        usuario = Usuario(username=data['correo'], email=data['correo'], first_name=data['nombre'])
        validate_password(data['contrasena'], usuario)
        return data

    def create(self, data):
        # El correo se usa como nombre de usuario: así se inicia sesión con el correo.
        return Usuario.objects.create_user(
            username=data['correo'], email=data['correo'],
            password=data['contrasena'], first_name=data['nombre'],
        )


class InicioSesionSerializer(serializers.Serializer):
    correo = serializers.EmailField()
    contrasena = serializers.CharField(write_only=True, style={'input_type': 'password'})

    def validate(self, data):
        usuario = authenticate(username=data['correo'].strip().lower(), password=data['contrasena'])
        if usuario is None or not usuario.is_active:
            # Mensaje genérico: no revela si el correo existe.
            raise serializers.ValidationError('Correo o contraseña incorrectos.')
        data['usuario'] = usuario
        return data

#Comentarios
#validate_password: aplica las mismas reglas de contraseña que el admin de Django.
#Mensaje genérico en el login: no dice si el correo existe, para no ayudar a adivinar cuentas.
#contrasena es write_only: nunca se devuelve en una respuesta.
