# Informe de laboratorio calificado

## Proyecto: Golazo Sports - Predicciones del Mundial

**Estudiante:** Miguel  
**Curso:** Laboratorio calificado / Computacion en la nube  
**Fecha:** 9 de junio de 2026  
**Repositorio:** Semana12-Nube  

## 1. Resumen ejecutivo

Golazo Sports es una aplicacion web educativa para registrar predicciones de partidos del Mundial de futbol, competir en salas privadas y acumular puntos segun la precision de cada pronostico. La aplicacion no involucra dinero real; usa una experiencia visual inspirada en sitios deportivos para hacer mas atractiva la interaccion.

La solucion incluye frontend en React, backend en Node.js con Express, base de datos PostgreSQL, balanceo con Nginx, contenedores Docker y una guia de despliegue en AWS EC2. Tambien incorpora pruebas automatizadas, prueba de estres con k6 y documentacion tecnica.

## 2. Objetivo del proyecto

Disenar y desarrollar una aplicacion que permita:

- Registrar usuarios e iniciar sesion de forma segura.
- Listar partidos del Mundial.
- Guardar predicciones antes del inicio del partido.
- Calcular puntos con cinco reglas de puntuacion.
- Mostrar ranking general y ranking por sala.
- Crear salas privadas e ingresar mediante codigo de invitacion.
- Permitir que un administrador registre resultados.
- Recalcular automaticamente puntos, bonus y rachas.
- Ejecutar la plataforma con Docker Compose.
- Demostrar escalamiento horizontal mediante dos instancias de API balanceadas por Nginx.

## 3. Alcance funcional

La aplicacion permite a los participantes competir por puntos. Cada usuario puede crear o unirse a salas, registrar predicciones, revisar su puntaje y comparar su posicion contra otros participantes. El administrador puede cargar resultados oficiales desde la interfaz o la API, y el sistema recalcula los puntajes de todos los usuarios.

La interfaz fue mejorada con una apariencia tipo sportsbook educativo: portada llamativa, paneles de mercado, tarjetas de partidos, franja promocional de bonus, ranking destacado, estadisticas inteligentes y panel de administracion.

## 4. Tecnologias utilizadas

| Capa | Tecnologia | Uso |
|---|---|---|
| Frontend | React + Vite | Interfaz de usuario y dashboard |
| Estilos | CSS + Bootstrap Icons | Diseno visual, iconos y experiencia deportiva |
| Backend | Node.js + Express | API REST, reglas de negocio y seguridad |
| Base de datos | PostgreSQL | Persistencia relacional |
| Seguridad | JWT, bcrypt, Helmet, rate limiting | Autenticacion, autorizacion y proteccion HTTP |
| Proxy | Nginx | Servir frontend y balancear peticiones API |
| Contenedores | Docker Compose | Ejecucion reproducible |
| Pruebas | Node test runner + k6 | Pruebas unitarias y prueba de estres |
| Nube | AWS EC2 | Despliegue propuesto en infraestructura cloud |

## 5. Arquitectura de la solucion

Flujo general:

1. El usuario accede desde el navegador a Nginx.
2. Nginx sirve la aplicacion React.
3. Las solicitudes `/api` se balancean entre `api1` y `api2`.
4. Ambas APIs se conectan a PostgreSQL.
5. PostgreSQL almacena usuarios, partidos, predicciones, salas y puntajes.

Diagrama logico:

```text
Usuario/Navegador
      |
      v
Nginx + React
      |
      +----> API Express 1
      |
      +----> API Express 2
                 |
                 v
             PostgreSQL
```

## 6. Modelo de datos principal

| Tabla | Proposito |
|---|---|
| `users` | Usuarios participantes y administradores |
| `teams` | Equipos del Mundial |
| `matches` | Partidos, fechas, estado y resultados |
| `predictions` | Marcadores pronosticados y puntos calculados |
| `rooms` | Salas o grupos privados |
| `room_members` | Relacion entre usuarios y salas |

El esquema usa claves primarias, claves foraneas, restricciones `CHECK`, valores unicos e indices para proteger la integridad y mejorar las consultas frecuentes.

## 7. Reglas de puntuacion implementadas

| Regla | Puntaje | Estado |
|---|---:|---|
| Resultado exacto | 5 puntos | Implementado |
| Ganador o empate correcto | 3 puntos | Implementado |
| Diferencia de goles correcta | +2 puntos | Implementado |
| Bonus por racha cada 3 aciertos consecutivos | +2 puntos | Implementado |
| Prediccion con mas de 24 horas de anticipacion | +1 punto | Implementado |

La logica se encuentra en `backend/src/scoring.js`. El recalculo automatico se ejecuta desde `backend/src/recalculate.js` cuando un administrador registra un resultado.

## 8. Funcionalidades entregadas

| Funcionalidad | Descripcion |
|---|---|
| Registro e inicio de sesion | Autenticacion con JWT y contrasenas cifradas con bcrypt |
| Sesion segura | Validacion de token, expiracion y cierre automatico |
| Predicciones | Registro y modificacion antes del inicio del partido |
| Bloqueo de predicciones | No se permite predecir si el partido ya empezo |
| Ranking general | Tabla de participantes con puntos acumulados |
| Ranking por sala | Ranking filtrado por grupo privado |
| Salas privadas | Creacion de salas y union mediante codigo de invitacion |
| Resultados admin | Carga de resultados por usuario administrador |
| Recalculo automatico | Actualizacion de puntos base, bonus anticipado y racha |
| Estadisticas inteligentes | Panel con predicciones, anticipadas, partidos pendientes y posicion |
| UI mejorada | Pantalla inicial y dashboard con estilo deportivo llamativo |

## 9. Endpoints principales

| Metodo | Ruta | Autorizacion | Descripcion |
|---|---|---|---|
| GET | `/api/health` | No | Salud de la API e instancia que responde |
| POST | `/api/auth/register` | No | Crear participante |
| POST | `/api/auth/login` | No | Iniciar sesion |
| GET | `/api/auth/me` | JWT | Validar sesion actual |
| GET | `/api/matches` | JWT | Listar partidos |
| GET | `/api/predictions/me` | JWT | Listar predicciones propias |
| PUT | `/api/predictions/:matchId` | JWT | Crear o modificar prediccion |
| GET | `/api/leaderboard` | JWT | Ranking general |
| GET | `/api/leaderboard?room=:id` | JWT | Ranking de sala |
| GET | `/api/rooms` | JWT | Listar salas del usuario |
| POST | `/api/rooms` | JWT | Crear sala |
| POST | `/api/rooms/join` | JWT | Unirse con codigo |
| PUT | `/api/admin/matches/:id/result` | Admin | Registrar resultado y recalcular puntajes |

## 10. Seguridad

La aplicacion implementa:

- Hash de contrasenas con bcrypt.
- JWT con firma `HS256`, emisor, audiencia y vencimiento.
- Rutas protegidas mediante middleware de autenticacion.
- Rutas administrativas protegidas por rol.
- Consultas parametrizadas contra PostgreSQL.
- Validacion de marcadores y datos obligatorios.
- Helmet para cabeceras seguras.
- Rate limiting para reducir abuso de la API.
- `trust proxy` configurado para funcionar correctamente detras de Nginx.
- Bloqueo de predicciones despues del inicio del partido.

## 11. Docker y ejecucion local

Comando principal:

```powershell
docker compose up --build
```

URL de acceso:

```text
http://localhost:8088
```

Servicios levantados:

| Servicio | Funcion |
|---|---|
| `web` | Nginx + React |
| `api1` | Primera instancia backend |
| `api2` | Segunda instancia backend |
| `db` | PostgreSQL |

## 12. Despliegue en AWS EC2

El proyecto incluye entregables para despliegue cloud:

- `docker-compose.prod.yml`
- `aws/ec2-user-data.sh`
- `aws/deploy-ec2.ps1`
- `aws/cloudformation.yml`
- `aws/README.md`

La propuesta de despliegue publica Nginx en el puerto 80 de EC2. PostgreSQL y las APIs quedan dentro de la red privada Docker. No se recomienda exponer directamente los puertos 3000 ni 5432.

## 13. Pruebas realizadas

### 13.1 Pruebas automatizadas

Se ejecutaron pruebas unitarias con:

```powershell
npm test
```

Resultado verificado:

```text
9 pruebas ejecutadas
9 pruebas aprobadas
0 pruebas fallidas
```

Casos cubiertos:

- JWT valido.
- Solicitud sin JWT.
- JWT firmado con secreto incorrecto.
- Resultado exacto con bonus anticipado.
- Ganador correcto.
- Diferencia correcta.
- Racha cada tres aciertos.
- Limite exacto de 24 horas sin bonus anticipado.
- Bonus de racha en el sexto acierto consecutivo.

### 13.2 Build de produccion

Se ejecuto:

```powershell
npm run build
```

Resultado: compilacion de frontend completada correctamente con Vite.

### 13.3 Prueba de estres con k6

Resultado documentado:

| Metrica | Resultado | Criterio |
|---|---:|---:|
| Usuarios virtuales maximos | 100 | 100 |
| Solicitudes completadas | 6,935 | Informativo |
| Tasa de error | 0.00% | Menor a 1% |
| Latencia promedio | 6.45 ms | Informativo |
| Latencia p95 | 16.26 ms | Menor a 500 ms |
| Throughput | 115.34 solicitudes/s | Informativo |

Los criterios de aceptacion fueron superados.

## 14. Evidencia de ejecucion

Durante la ejecucion con Docker Compose se confirmo:

- Imagenes `semana12-nube-web`, `semana12-nube-api1` y `semana12-nube-api2` construidas correctamente.
- Contenedor PostgreSQL inicializado y saludable.
- APIs `api1` y `api2` escuchando en el puerto 3000.
- Nginx sirviendo la aplicacion en `http://localhost:8088`.
- Login, listado de partidos, ranking, salas y predicciones respondiendo correctamente.
- Predicciones guardadas mediante `PUT /api/predictions/:matchId`.

## 15. Matriz de cumplimiento del laboratorio

| Requisito | Estado | Evidencia |
|---|---|---|
| Aplicacion educativa sin dinero real | Cumple | README e interfaz |
| Registrar predicciones | Cumple | `PUT /api/predictions/:matchId` |
| Resultado exacto 5 puntos | Cumple | `scoring.js` y pruebas |
| Ganador correcto 3 puntos | Cumple | `scoring.js` y pruebas |
| Diferencia correcta +2 puntos | Cumple | `scoring.js` y pruebas |
| Bonus por racha +2 | Cumple | `applyStreakBonuses` |
| Prediccion anticipada +1 | Cumple | Validacion de mas de 24 horas |
| Mostrar participantes y puntaje | Cumple | Ranking general y ranking por sala |
| Estadisticas opcionales | Cumple | Panel de estadisticas inteligentes |
| Crear salas/grupos | Cumple | `POST /api/rooms` |
| Invitacion por codigo | Cumple | `POST /api/rooms/join` |
| Funcionalidad administrativa | Cumple | Panel admin y endpoint de resultados |
| Contenedores Docker | Cumple | Dockerfiles y Compose |
| Balanceo entre APIs | Cumple | Nginx con `api1` y `api2` |
| Despliegue cloud propuesto | Cumple | Carpeta `aws/` |

## 16. Entregables incluidos

| Entregable | Archivo o ubicacion |
|---|---|
| Codigo fuente frontend | `frontend/` |
| Codigo fuente backend | `backend/` |
| Script de base de datos | `database/init.sql` |
| Docker Compose local | `docker-compose.yml` |
| Docker Compose produccion | `docker-compose.prod.yml` |
| Documentacion API | `docs/API.md` |
| Arquitectura | `docs/ARQUITECTURA.md` |
| Plan de pruebas | `docs/PRUEBAS.md` |
| Matriz de requisitos | `docs/MATRIZ-REQUISITOS.md` |
| Guia AWS | `aws/README.md` |
| Script despliegue EC2 | `aws/deploy-ec2.ps1` |
| User Data EC2 | `aws/ec2-user-data.sh` |
| Plantilla CloudFormation | `aws/cloudformation.yml` |
| Prueba de estres | `stress/k6.js` y `stress/run.ps1` |
| Informe final | `docs/INFORME-LABORATORIO.docx` |

## 17. Conclusiones

El proyecto cumple con los requisitos del laboratorio calificado. La aplicacion permite registrar predicciones del Mundial, acumular puntos mediante las cinco reglas solicitadas, competir en rankings, crear salas privadas con invitacion y administrar resultados. Ademas, incorpora seguridad, pruebas, contenedores, balanceo de carga y una propuesta de despliegue en AWS EC2.

La interfaz fue mejorada para ofrecer una experiencia mas llamativa y profesional, manteniendo el enfoque educativo y sin incluir dinero real.

## 18. Recomendaciones

- Adjuntar capturas de pantalla del login, dashboard, ranking, salas y panel admin.
- Adjuntar captura de `docker compose up --build` mostrando los contenedores activos.
- Adjuntar captura de la prueba k6 si el docente la solicita.
- Para produccion real, usar HTTPS, secretos robustos y base de datos administrada como Amazon RDS.
