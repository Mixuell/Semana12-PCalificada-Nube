# Plan de pruebas

## Pruebas automatizadas

La lógica de puntuación está aislada en `backend/src/scoring.js` y se valida con
el runner nativo de Node.js.

| Caso | Entrada | Resultado esperado |
|---|---|---|
| Exacto anticipado | Predice 2-1, termina 2-1, más de 24 h | 5 + 1 |
| Ganador correcto | Predice 4-0, termina 2-1 | 3 |
| Diferencia correcta | Predice 3-2, termina 2-1 | 3 + 2 |
| Racha | Tres ganadores consecutivos | +2 en el tercero |
| Racha cortada | Falla un ganador | Contador vuelve a cero |

Ejecutar con `npm test`.

## Pruebas funcionales manuales

| ID | Procedimiento | Resultado esperado |
|---|---|---|
| F01 | Registrar un correo nuevo | Ingresa al panel y recibe JWT |
| F02 | Intentar registrar el mismo correo | Respuesta 409 |
| F03 | Guardar predicción futura | Se muestra al recargar |
| F04 | Guardar predicción de partido iniciado | Respuesta 409 |
| F05 | Crear sala | Aparece con código de invitación |
| F06 | Unirse desde otro usuario con código | Aparece la sala y ranking privado |
| F07 | Administrador carga resultado | Se recalculan ranking y puntos |
| F08 | Participante intenta cargar resultado | Respuesta 403 |

## Prueba de estrés

Archivo: `stress/k6.js`.

1. Levantar la plataforma con `docker compose up --build`.
2. Ejecutar `.\stress\run.ps1`.
3. Registrar tasa de error, throughput y percentil 95.
4. Comprobar distribución llamando varias veces `/api/health`; el campo
   `instance` debe alternar entre contenedores.
5. Adjuntar captura de resultados a la entrega.

### Criterios de aceptación

- Tasa de error menor a 1%.
- p95 menor a 500 ms en el equipo de prueba.
- Ninguna réplica se detiene.
- La plataforma sigue respondiendo al terminar la carga.

### Resultado verificado - 9 de junio de 2026

| Métrica | Resultado | Criterio |
|---|---:|---:|
| Usuarios virtuales máximos | 100 | 100 |
| Solicitudes completadas | 6,935 | Informativo |
| Tasa de error | 0.00% | Menor a 1% |
| Latencia promedio | 6.45 ms | Informativo |
| Latencia p95 | 16.26 ms | Menor a 500 ms |
| Throughput | 115.34 solicitudes/s | Informativo |

Todos los criterios de aceptación fueron superados. El endpoint de salud se
mantiene fuera del rate limiting para permitir monitoreo continuo; las rutas de
negocio conservan el límite de seguridad.
