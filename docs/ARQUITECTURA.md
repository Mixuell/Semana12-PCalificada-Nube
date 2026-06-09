# Arquitectura y escalamiento

## Diagrama

```mermaid
flowchart LR
  U[Usuario / navegador] --> N[Nginx + React]
  N -->|least_conn /api| A1[Node.js + Express API 1]
  N -->|least_conn /api| A2[Node.js + Express API 2]
  A1 --> P[(PostgreSQL)]
  A2 --> P
```

## Componentes

| Componente | Tecnología | Responsabilidad |
|---|---|---|
| Web | React, Vite, Bootstrap | Interfaz, predicciones, ranking y salas |
| Proxy/balanceador | Nginx | Archivos estáticos y distribución de peticiones |
| API | Node.js, Express | Autenticación, validación y reglas de negocio |
| Datos | PostgreSQL | Persistencia, integridad relacional e índices |
| Contenedores | Docker Compose | Entorno reproducible y dos réplicas de API |

## Decisiones

- La API es **stateless**: el JWT viaja en cada solicitud, por lo que cualquier
  réplica puede atenderla.
- Ambas réplicas comparten PostgreSQL. Un pool de conexiones limita el consumo.
- Nginx usa `least_conn` para enviar nuevas solicitudes a la réplica con menos
  conexiones activas.
- Las restricciones y claves foráneas protegen la integridad de los datos.
- El índice por usuario, partido, sala y fecha sostiene las consultas frecuentes.
- La transacción de carga de resultados incluye el recálculo de puntuaciones.

## Escalamiento

La demostración usa `api1` y `api2`. En producción se puede migrar el mismo
diseño a AWS:

- React/Nginx en CloudFront + S3 o contenedores ECS.
- API en ECS Fargate o EC2 Auto Scaling Group.
- Application Load Balancer delante de las réplicas.
- PostgreSQL administrado en Amazon RDS Multi-AZ.
- Secrets Manager para credenciales y CloudWatch para métricas/logs.

El escalamiento horizontal se activa agregando réplicas de API y registrándolas
en el balanceador. La base de datos puede escalar lecturas con réplicas y
verticalmente según métricas.

## Implementación AWS EC2 incluida

Para el laboratorio se incluye `docker-compose.prod.yml`, que publica Nginx en
el puerto 80 de EC2 y mantiene PostgreSQL y ambas APIs en la red privada de
Docker. El directorio `aws/` contiene el User Data de preparación, un script de
despliegue y la guía completa.

## Seguridad

- Contraseñas almacenadas como hash bcrypt.
- JWT con expiración de 12 horas.
- Validación de entradas y consultas parametrizadas.
- Helmet, CORS, límite de JSON y rate limiting.
- Rutas administrativas protegidas por rol.
- Predicciones bloqueadas después del inicio del partido.

En producción se debe usar HTTPS, restringir CORS, rotar secretos, auditar
acciones administrativas y no publicar PostgreSQL en Internet.
