import { defineRailway, github, project, service } from "railway/iac";
// This repository manages only its own resources in the environment. Other
// repositories export their own partial name.
// See https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = "backend";
export default defineRailway(() => {
  const backend = service("backend", {
    source: github("ramavillani/puente-innovation", { branch: "main" }),
    build: { buildCommand: "mvn -B -DskipTests package", buildEnvironment: "V3", builder: "RAILPACK" },
    start: "java -jar target/gestion-transporte-0.1.0-SNAPSHOT.jar",
    healthcheck: "/api/health",
    healthcheckTimeout: 300,
  });
  const frontend = service("frontend", {
    source: github("ramavillani/puente-innovation", { branch: "main", rootDirectory: "frontend" }),
    build: { buildCommand: "npm run build", buildEnvironment: "V3", builder: "RAILPACK" },
    start: "npm start",
    healthcheck: "/health",
    healthcheckTimeout: 120,
  });

  return project("puente-innovation", {
    variables: { managed: false },
    resources: [backend, frontend],
  });
});
