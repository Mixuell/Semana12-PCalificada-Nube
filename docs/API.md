# API REST

Base URL: `/api`

| Método | Ruta | Autorización | Descripción |
|---|---|---|---|
| GET | `/health` | No | Salud e instancia que respondió |
| POST | `/auth/register` | No | Crear participante |
| POST | `/auth/login` | No | Iniciar sesión |
| GET | `/auth/me` | JWT | Validar token y obtener usuario actual |
| GET | `/matches` | JWT | Listar partidos |
| GET | `/predictions/me` | JWT | Predicciones propias |
| PUT | `/predictions/:matchId` | JWT | Crear o modificar predicción |
| GET | `/leaderboard?room=:id` | JWT | Ranking general o de sala |
| GET | `/rooms` | JWT | Salas del usuario |
| POST | `/rooms` | JWT | Crear sala |
| POST | `/rooms/join` | JWT | Unirse con `{ "code": "..." }` |
| PUT | `/admin/matches/:id/result` | Admin | Finalizar partido y puntuar |

Las respuestas de error usan el formato:

```json
{ "error": "Descripción legible" }
```

## Autenticación JWT

Al iniciar sesión o registrarse, la API devuelve un JWT firmado con `HS256`.
El token incluye `sub` con el identificador del usuario, su rol, emisor,
audiencia y vencimiento de 12 horas.

Las rutas protegidas requieren:

```http
Authorization: Bearer {token}
```

El backend verifica firma, algoritmo, emisor, audiencia y expiración antes de
permitir el acceso. El frontend valida la sesión con `GET /auth/me` al cargar y
cierra automáticamente la sesión cuando cualquier ruta devuelve `401`.
