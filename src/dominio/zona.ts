import { Ubicacion } from './ubicacion';

/** Zona de distribución del área metropolitana de Cúcuta (coordenadas aproximadas, uso académico). */
export class Zona {
  constructor(readonly id: string, readonly nombre: string, readonly centro: Ubicacion) {}
}

export const ZONAS: readonly Zona[] = [
  new Zona('centro', 'Centro', new Ubicacion(7.8891, -72.5050)),
  new Zona('atalaya', 'Atalaya', new Ubicacion(7.8980, -72.5380)),
  new Zona('libertad', 'La Libertad', new Ubicacion(7.8840, -72.4870)),
  new Zona('industrial', 'Zona Industrial', new Ubicacion(7.9230, -72.4960)),
  new Zona('prados', 'Prados del Este', new Ubicacion(7.9020, -72.4760)),
  new Zona('patios', 'Los Patios', new Ubicacion(7.8360, -72.5060)),
  new Zona('villa', 'Villa del Rosario', new Ubicacion(7.8340, -72.4740)),
];

/** Bodega principal de Transportes y Logística del Norte (dato simulado). */
export const BODEGA = new Zona('bodega', 'Bodega principal', new Ubicacion(7.9150, -72.5150));

export function zonaPorId(id: string): Zona {
  const z = [...ZONAS, BODEGA].find((x) => x.id === id);
  if (!z) throw new RangeError(`Zona desconocida: ${id}`);
  return z;
}

/** Radio dentro del cual un vehículo se considera en la bodega (refinamiento R1). */
export const RADIO_BODEGA_KM = 1.5;

/** Zona de una ubicación: la bodega si está a menos de 1,5 km de ella, o la zona más cercana. */
export function zonaDe(u: Ubicacion): Zona {
  if (BODEGA.centro.distanciaKm(u) <= RADIO_BODEGA_KM) return BODEGA;
  return ZONAS.reduce((mejor, z) => (z.centro.distanciaKm(u) < mejor.centro.distanciaKm(u) ? z : mejor));
}
