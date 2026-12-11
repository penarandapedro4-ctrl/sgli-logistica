/** Escapa texto para insertarlo en HTML sin riesgo de inyección. */
export const esc = (t: unknown): string =>
  String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export const hora = (d: Date): string => d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });

export function haceCuanto(d: Date, ahora = new Date()): string {
  const s = Math.max(0, Math.round((ahora.getTime() - d.getTime()) / 1000));
  if (s < 60) return `hace ${s} s`;
  return `hace ${Math.round(s / 60)} min`;
}

export const ETIQUETA_ESTADO: Record<string, string> = {
  'disponible': 'Disponible', 'en-ruta': 'En ruta', 'mantenimiento': 'Mantenimiento', 'sin-senal': 'Sin señal',
  'registrado': 'Registrado', 'asignado': 'Asignado', 'en-transito': 'En tránsito', 'entregado': 'Entregado', 'cancelado': 'Cancelado',
};

export const insignia = (estado: string): string => `<span class="insignia ${esc(estado)}">${esc(ETIQUETA_ESTADO[estado] ?? estado)}</span>`;

export function el<T extends HTMLElement = HTMLElement>(raiz: ParentNode, sel: string): T {
  const x = raiz.querySelector<T>(sel);
  if (!x) throw new Error(`No se encontró ${sel}`);
  return x;
}
