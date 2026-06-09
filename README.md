# Golazo - Predicciones del Mundial

Aplicación educativa full stack para registrar predicciones de partidos, competir
en salas privadas y acumular puntos. No involucra dinero real.

## Inicio rápido con Docker

Requisito: Docker Desktop con Docker Compose.

```powershell
docker compose up --build
```

Abrir `http://localhost:8088`.

## Despliegue en AWS EC2

El proyecto incluye una configuración de producción para EC2, instalación de
Docker mediante User Data y un script de despliegue desde PowerShell:

- [`docker-compose.prod.yml`](docker-compose.prod.yml)
- [`aws/ec2-user-data.sh`](aws/ec2-user-data.sh)
- [`aws/deploy-ec2.ps1`](aws/deploy-ec2.ps1)
- [Guía completa de AWS EC2](aws/README.md)

Usuarios precargados:

| Rol | Correo | Contraseña |
|---|---|---|
| Participante | `demo@correo.com` | `demo123` |
| Administrador | `admin@correo.com` | `admin123` |

Para reiniciar completamente los datos:

```powershell
docker compose down -v
docker compose up --build
```

## Ejecución local

Requiere Node.js 22 y PostgreSQL 17. Crear la base con
[`database/init.sql`](database/init.sql), copiar `.env.example` a `.env` y ejecutar:

```powershell
npm install
npm run dev
```

Frontend: `http://localhost:5173`. API: `http://localhost:3000/api`.

## Funcionalidad

- Registro e inicio de sesión con JWT y contraseñas cifradas con bcrypt.
- Validación JWT con firma HS256, emisor, audiencia, expiración y roles.
- Cierre automático de sesión cuando el token vence o es inválido.
- Registro y modificación de predicciones hasta el inicio del partido.
- Ranking general y ranking filtrado por sala.
- Creación de salas y acceso mediante código de invitación.
- Carga administrativa de resultados mediante API.
- Recálculo automático de puntos y rachas al registrar un resultado.
- Dos instancias del backend balanceadas por Nginx.
- Despliegue reproducible en AWS EC2.
- Health check, rate limiting, cabeceras seguras e índices de base de datos.

### Registrar un resultado como administrador

Obtener un token con `POST /api/auth/login` y luego:

```http
PUT /api/admin/matches/{id}/result
Authorization: Bearer {token}
Content-Type: application/json

{"home_score": 2, "away_score": 1}
```

## Sistema de puntuación

| Condición | Puntos |
|---|---:|
| Marcador exacto | 5 |
| Ganador o empate correcto, sin exacto | 3 |
| Diferencia correcta, sin exacto | +2 |
| Cada tercer acierto consecutivo de ganador/empate | +2 |
| Predicción registrada con más de 24 horas | +1 |

La diferencia se acumula con el ganador correcto para que esa regla tenga efecto.
Un marcador exacto recibe los 5 puntos base, sin sumar nuevamente ganador y
diferencia. Las predicciones dentro de las últimas 24 horas solo reciben puntos
base.

## Pruebas

Pruebas unitarias de puntuación:

```powershell
npm test
```

Build de producción:

```powershell
npm run build
```

Prueba de estrés con k6:

```powershell
.\stress\run.ps1
```

El escenario incrementa la carga hasta 100 usuarios virtuales y valida:

- Menos de 1% de solicitudes fallidas.
- Percentil 95 de latencia menor a 500 ms.
- Respuesta correcta de `/api/health`.

Los resultados reales dependen del equipo. Para la entrega, ejecutar la prueba y
adjuntar una captura de la salida de k6 como evidencia.

## Documentación

- [Arquitectura y escalamiento](docs/ARQUITECTURA.md)
- [Plan y casos de prueba](docs/PRUEBAS.md)
- [API](docs/API.md)
- [Matriz de cumplimiento](docs/MATRIZ-REQUISITOS.md)
