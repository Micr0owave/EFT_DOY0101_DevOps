# Declaración de uso de IA

## Declaración

Se usó IA generativa como **apoyo** para scaffolding, redacción, revisión y propuestas de pruebas. No se usó para inventar resultados, capturas, métricas ni autoría. Las decisiones técnicas, la ejecución de comandos, la validación de evidencias y la defensa oral son responsabilidad del autor del EFT.

## Para qué se usó

| Área | Uso | Control humano |
|---|---|---|
| Scaffolding | Propuestas de estructura de workflows, Dockerfiles, manifiestos y documentos | Revisión archivo por archivo; se descartó lo que no aplicaba |
| Redacción | Borradores de README, guion, preguntas y documentación técnica | Corrección de afirmaciones, enlaces y estado real |
| Revisión | Detección de inconsistencias, enlaces rotos y brechas de evidencia | Validación con el repositorio y ejecución de comandos |
| Pruebas | Ideas de casos y comandos de verificación | Ejecución y resultado verificados por el autor |
| Seguridad | Recordatorios de secretos, permisos y non-root | Revisión de Dockerfiles, manifiestos y `.gitignore` |

## Para qué no se usó

- No se generaron capturas, logs, métricas ni resultados de pipelines.
- No se redactaron reflexiones personales ni opiniones atribuidas al autor.
- No se delegó la decisión de arquitectura, la elección de herramientas ni la priorización de la pauta.
- No se usó para responder la presentación en vivo.

## Validación

Cada afirmación técnica de la documentación debe poder contrastarse con:

1. Un archivo del repositorio (ruta y línea).
2. Un comando ejecutado y su salida.
3. Un artefacto de CI o una captura real indexada en `docs/evidence/README.md`.

Si no hay evidencia, el texto lo dice: "definido", "pendiente" o "no ejecutado". Esa distinción es parte de la honestidad del trabajo.

## Limitaciones

- La IA puede producir enlaces, nombres de archivo o resultados plausibles pero falsos; por eso se revisó cada ruta.
- La documentación puede quedar desactualizada si el código cambia después; el autor debe actualizarla en el mismo PR.
- La IA no reemplaza la comprensión: en la defensa se debe explicar por qué se eligió Git Flow, cómo se ejecutan los tests, qué bloquea el pipeline y qué no está implementado.

## Autoría

El repositorio y sus evidencias se atribuyen al autor del EFT. La IA es una herramienta de apoyo declarada; no se presenta como coautora ni se usa para ocultar trabajo no realizado.
