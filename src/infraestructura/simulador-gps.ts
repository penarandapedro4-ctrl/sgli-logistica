import { Ubicacion, type Vehiculo } from '../dominio';

/** Fuente de posiciones GPS. En producción sería el dispositivo del vehículo o la app del conductor. */
export interface ProveedorGPS {
  /** Nueva posición del vehículo, o null si el dispositivo no reporta. */
  siguientePosicion(vehiculo: Vehiculo, destino: Ubicacion | null): Ubicacion | null;
}

/** Generador pseudoaleatorio con semilla, para que la simulación sea repetible en las pruebas. */
export class Aleatorio {
  constructor(private semilla: number) {}
  siguiente(): number {
    this.semilla = (this.semilla * 1664525 + 1013904223) % 4294967296;
    return this.semilla / 4294967296;
  }
}

/**
 * Simulador del prototipo: los vehículos en ruta avanzan hacia su destino a una velocidad urbana
 * y los vehículos de la lista sinSenal dejan de reportar, para probar las alertas de conectividad.
 */
export class SimuladorGPS implements ProveedorGPS {
  constructor(
    private readonly sinSenal: ReadonlySet<string> = new Set(),
    private readonly kmPorPaso = 0.35,
    private readonly azar = new Aleatorio(7),
  ) {}

  siguientePosicion(v: Vehiculo, destino: Ubicacion | null): Ubicacion | null {
    if (this.sinSenal.has(v.placa)) return null;
    if (v.estado === 'en-ruta' && destino) return v.ubicacion.avanzarHacia(destino, this.kmPorPaso * (0.7 + this.azar.siguiente() * 0.6));
    return v.ubicacion; // detenido: reporta la misma posición como señal de vida
  }
}
