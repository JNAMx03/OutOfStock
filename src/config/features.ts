// ============================================
// INTERRUPTORES DE FUNCIONES (feature flags)
// ============================================
// Permiten ocultar partes de la app sin borrar su código.
// Para reactivar una función, cambia su valor a `true`.
// Decisión y motivo: docs/VISION.md ("Lo que se congela") y docs/BITACORA.md (Paso 0.7).

export const features = {
  /**
   * Varias tiendas: selector de tienda en el Inicio, "Mis Tiendas" en Más
   * y la ruta /stores-management.
   * Apagado: el negocio trabaja con una sola tienda (la primera).
   */
  multiStore: false,

  /**
   * Personal por invitación: opción "Personal" en Más y la ruta /staff.
   * Apagado: en la Fase 1 se reemplaza por "el dueño crea la cuenta del vendedor".
   */
  staffInvites: false,
} as const;

export type FeatureName = keyof typeof features;

/** Devuelve si una función está activa */
export function isFeatureEnabled(name: FeatureName): boolean {
  return features[name];
}
