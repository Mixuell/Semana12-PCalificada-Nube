# Despliegue en AWS EC2

Este procedimiento despliega toda la solución en una instancia EC2 usando
Docker Compose. Nginx queda publicado en el puerto 80 y balancea las solicitudes
entre `api1` y `api2`.

## Arquitectura EC2

```mermaid
flowchart LR
  I[Internet] -->|HTTP 80| E[EC2 Amazon Linux 2023]
  E --> N[Nginx + React]
  N --> A1[API Express 1]
  N --> A2[API Express 2]
  A1 --> P[(PostgreSQL)]
  A2 --> P
```

## 1. Crear instancia

En AWS crear una instancia con:

- AMI: Amazon Linux 2023.
- Tipo recomendado para laboratorio: `t3.small` o superior.
- Almacenamiento: mínimo 20 GB.
- Par de claves `.pem`.
- Security Group:

| Tipo | Puerto | Origen |
|---|---:|---|
| SSH | 22 | Solo la IP del administrador |
| HTTP | 80 | `0.0.0.0/0` |

No abrir los puertos `3000` ni `5432`; API y PostgreSQL solo se comunican dentro
de la red privada de Docker.

## 2. Preparar EC2

Al crear la instancia, copiar el contenido de `ec2-user-data.sh` en **User
data**. El script instala Docker, Git y habilita el servicio.

## 3. Configurar secretos

En el equipo local:

```powershell
Copy-Item .env.production.example .env.production
```

Editar `.env.production` y usar contraseñas fuertes. Este archivo está excluido
de Git.

## 4. Desplegar

Desde PowerShell:

```powershell
.\aws\deploy-ec2.ps1 `
  -HostName "IP_PUBLICA_EC2" `
  -KeyPath "C:\ruta\llave.pem"
```

La aplicación queda disponible en `http://IP_PUBLICA_EC2`.

## 5. Verificar

```powershell
curl http://IP_PUBLICA_EC2/api/health
ssh -i C:\ruta\llave.pem ec2-user@IP_PUBLICA_EC2 "cd /opt/golazo && docker compose -f docker-compose.prod.yml ps"
```

Varias llamadas a `/api/health` deben mostrar identificadores de instancia
alternados, demostrando el balanceo Nginx.

## 6. Stress testing contra EC2

```powershell
Get-Content -Raw .\stress\k6.js |
  docker run --rm -i -e BASE_URL=http://IP_PUBLICA_EC2 grafana/k6 run -
```

Antes de ejecutar una carga alta, confirmar los límites permitidos por AWS y el
tamaño de la instancia. Para un laboratorio, el escenario incluido sube hasta
100 usuarios virtuales.

## Operación

Actualizar despliegue:

```powershell
.\aws\deploy-ec2.ps1 -HostName "IP_PUBLICA_EC2" -KeyPath "C:\ruta\llave.pem"
```

Consultar logs:

```bash
cd /opt/golazo
docker compose -f docker-compose.prod.yml logs --tail=100
```

## Creación opcional con CloudFormation

La plantilla `cloudformation.yml` crea la instancia EC2 y el Security Group:

```powershell
aws cloudformation deploy `
  --template-file .\aws\cloudformation.yml `
  --stack-name golazo-ec2 `
  --parameter-overrides KeyName=NOMBRE_LLAVE AdminCidr=TU_IP/32
```

La salida `PublicIp` indica la IP que debe usarse con `deploy-ec2.ps1`.
