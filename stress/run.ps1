Get-Content -Raw "$PSScriptRoot/k6.js" |
  docker run --rm -i -e BASE_URL=http://host.docker.internal:8088 grafana/k6 run -
