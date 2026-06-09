param(
  [Parameter(Mandatory = $true)]
  [string]$HostName,

  [Parameter(Mandatory = $true)]
  [string]$KeyPath,

  [string]$User = "ec2-user"
)

$target = "${User}@${HostName}"
$projectRoot = Split-Path -Parent $PSScriptRoot

ssh -i $KeyPath $target "sudo mkdir -p /opt/golazo && sudo chown ${User}:${User} /opt/golazo"
scp -i $KeyPath -r `
  "$projectRoot/backend" `
  "$projectRoot/frontend" `
  "$projectRoot/database" `
  "$projectRoot/stress" `
  "$projectRoot/docker-compose.prod.yml" `
  "${target}:/opt/golazo/"
scp -i $KeyPath "$projectRoot/.env.production" "${target}:/opt/golazo/.env"
ssh -i $KeyPath $target "cd /opt/golazo && docker compose -f docker-compose.prod.yml up -d --build"
