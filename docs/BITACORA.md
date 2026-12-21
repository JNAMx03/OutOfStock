# Bitácora — OutOfStock

> Registro de todo lo que se hace en el proyecto: qué se cambió, por qué y qué se decidió.
> Lo más reciente va arriba. Cada entrada indica la fase y el paso del [ROADMAP](ROADMAP.md).

---

## 2026-12-20 — Fase 0: Limpieza y bases

Rama: `fase-0-limpieza` (se une a `main` cuando el dueño la revise y apruebe).

### Decisiones tomadas con el dueño antes de empezar
| Tema | Decisión | Motivo |
|---|---|---|
| Git | Trabajar en la rama `fase-0-limpieza`, un commit por paso | `main` queda intacto si algo sale mal; cada paso se puede revisar aparte |
| Identidad | appId `com.outofstock.app`, nombre **OutOfStock** en todos lados | Hoy había 3 nombres distintos (`io.ionic.starter`, "InventoryApp", "Ionic App"); el appId conviene fijarlo antes de publicar en Play Store |
| Archivos sin uso | Borrarlos | Git guarda el historial; código muerto confunde |
| Funciones de "gran tienda" | Ocultarlas con interruptores en `src/config/features.ts` | Se ocultan sin borrar código y se reactivan cambiando un valor |

### Hallazgos de la revisión
- 5 archivos sin uso: `TopBar.vue`, `utils/formatters.ts` y `utils/validators.ts` (vacíos); `HomePage.vue` y `DashboardPage.vue` (no están en el router).
- `src/.env.development` y `src/.env.production` **no los carga Vite** (Vite busca los `.env` en la raíz del proyecto) y ningún código usa esas variables. Se borra el de desarrollo (está en git); el de producción es un archivo local fuera de git y no se toca. En la Fase 1 se crea `.env.example` en la raíz para Supabase.
- Pinpoint (analítica de AWS) no se usa en el código; solo existe en `amplify/`. Se retira en la Fase 1 junto con todo Amplify.
- 147 llamadas a `console.*` en el código.

### Pasos
<!-- Cada paso se completa abajo a medida que se hace -->

### Paso 0.1 — Documentación base
- Se agregan `CLAUDE.md` (guía para Claude Code) y `docs/` con `VISION.md`, `ARQUITECTURA.md`, `ROADMAP.md` y esta bitácora.
- Antes, en conversaciones del 2026-12-02 al 2026-12-20: se analizó el proyecto, se hicieron dos rondas de preguntas sobre el negocio y se eligió **Supabase** como backend (decisión D4).

### Paso 0.2 — Errores de lint
- `src/components/layout/SideMenu.vue`: se quitó la variable `router` (se creaba pero nunca se usaba) y la función `getStoreTypeIconName`, que solo la usaba una línea de la plantilla que estaba comentada; también se quitaron esa línea comentada y los imports que quedaron sobrando (`useRouter`, `getStoreTypeIcon`).
- Resultado: `npm run lint` y `vue-tsc` sin errores. No cambia nada visible en la app.
