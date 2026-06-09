# Matriz de cumplimiento

| Requisito | Estado | Evidencia |
|---|---|---|
| Contenedores Docker | Implementado | `backend/Dockerfile`, `frontend/Dockerfile` |
| Docker Compose | Implementado | `docker-compose.yml`, `docker-compose.prod.yml` |
| Nube AWS EC2 | Implementado para despliegue | `aws/cloudformation.yml`, `aws/deploy-ec2.ps1`, `aws/README.md` |
| Balanceo Nginx | Implementado | `frontend/nginx.conf`, upstream `api1` y `api2` con `least_conn` |
| Escalamiento horizontal | Implementado | Dos servicios API independientes en Compose |
| Pruebas de estres | Implementado con k6 | `stress/k6.js`, `stress/run.ps1`, `docs/PRUEBAS.md` |
| Apache JMeter | No requerido | El enunciado permite Apache JMeter o k6; se eligio k6 |

## Laboratorio calificado: predicciones del Mundial

| Requisito | Estado | Evidencia |
|---|---|---|
| Aplicacion educativa sin dinero real | Implementado | `README.md`, pantalla de autenticacion y descripcion del proyecto |
| Registrar predicciones de partidos | Implementado | `PUT /api/predictions/:matchId`, tarjetas de partidos en `frontend/src/App.jsx` |
| Bloquear predicciones al iniciar el partido | Implementado | Validacion por `starts_at` en `backend/src/app.js` |
| Resultado exacto: 5 puntos | Implementado | `backend/src/scoring.js`, `backend/test/scoring.test.js` |
| Ganador/empate correcto: 3 puntos | Implementado | `backend/src/scoring.js`, `backend/test/scoring.test.js` |
| Diferencia correcta: +2 puntos | Implementado | `backend/src/scoring.js`, `backend/test/scoring.test.js` |
| Bonus por racha: +2 cada 3 aciertos | Implementado | `applyStreakBonuses`, pruebas de tercer y sexto acierto |
| Prediccion anticipada: +1 si supera 24h | Implementado | `calculatePredictionScore`, prueba del limite exacto de 24h |
| Participantes y puntaje acumulado | Implementado | `GET /api/leaderboard`, panel de ranking general/sala |
| Estadisticas con IA/opcional | Implementado como analisis inteligente local | Panel `Estadisticas inteligentes` en `frontend/src/App.jsx` |
| Salas/grupos con invitacion | Implementado | `POST /api/rooms`, `POST /api/rooms/join`, codigos `invite_code` |
| Ranking por sala | Implementado | `GET /api/leaderboard?room=:id` y selector de sala |
| Carga de resultados | Implementado | API admin y panel visible para usuarios `admin` |

## Resultado confirmado

- Los cuatro contenedores estan activos.
- PostgreSQL reporta estado saludable.
- Las respuestas de `/api/health` alternan entre las dos instancias API.
- k6 alcanzo 100 usuarios virtuales, 6,935 solicitudes, 0.00% de error y
  latencia p95 de 16.26 ms.

AWS EC2 queda listo para desplegar, pero crear recursos reales requiere una
cuenta AWS, credenciales configuradas y puede generar costos.
