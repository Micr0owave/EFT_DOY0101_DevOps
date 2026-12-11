# Declaración de uso de IA

Usé IA (ChatGPT/Codex) como apoyo para trabajar más ordenado en la entrega, pero no para inventar resultados ni para reemplazar lo que tenía que entender.

## Para qué la usé

- **Guiarme:** para revisar la pauta y no dejar fuera indicadores (Git Flow, CI/CD, Docker, seguridad, Kubernetes, Istio, observabilidad).
- **Ordenarme:** para armar una lista de tareas y estructura de carpetas (`deploy/`, `docs/`, `scripts/`, `.github/`).
- **Entender mejor:** para aclarar dudas puntuales de comandos/configuración (por ejemplo kustomize, Istio, GitHub Actions) y después probarlos.
- **Redactar mejor:** para mejorar la redacción de README, guion y documentación técnica, y luego ajustar el texto a lo que realmente hice.

## Qué no hice con IA

- No inventé capturas, métricas, logs ni resultados.
- No usé IA para escribir reflexiones personales.
- No dejé respuestas "copiadas" sin revisarlas: los comandos y archivos los revisé y probé en mi entorno cuando fue posible.

## Cómo lo validé

- Comparando cada sección de la pauta con archivos reales del repo.
- Ejecutando pruebas/builds/local (`mvn test`, `docker build`, `kubectl kustomize`) y dejando constancia de lo que sí salió y lo que quedó pendiente (por ejemplo evidencia AWS por sesión del Learner Lab).

En resumen: la IA me sirvió para guiarme y ordenar el trabajo; las decisiones y la validación final las hice yo.
