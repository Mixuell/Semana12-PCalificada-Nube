import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "15s", target: 25 },
    { duration: "30s", target: 100 },
    { duration: "15s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<500"],
  },
};

const base = __ENV.BASE_URL || "http://localhost:8088";

export default function () {
  const response = http.get(`${base}/api/health`);
  check(response, {
    "estado 200": (r) => r.status === 200,
    "respuesta saludable": (r) => r.json("status") === "ok",
  });
  sleep(0.4);
}
