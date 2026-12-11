import type { ReporteUbicacion } from '../dominio';
import type { Almacenamiento } from './almacenamiento';

const CLAVE = 'cola_reportes';
export const MAX_REPORTES_EN_COLA = 500;

/**
 * Caché local de reportes GPS (criterio de aceptación de resiliencia): mientras no hay red,
 * los reportes se guardan en el dispositivo y se envían en orden al recuperar la conexión.
 */
export class ColaSinConexion {
  constructor(private readonly almacen: Almacenamiento) {}

  private leer(): ReporteUbicacion[] { return this.almacen.leer<ReporteUbicacion[]>(CLAVE) ?? []; }

  get pendientes(): number { return this.leer().length; }

  encolar(r: ReporteUbicacion): void {
    const cola = this.leer();
    cola.push(r);
    // Si la cola se llena se descartan los más antiguos: la última posición es la que importa.
    this.almacen.guardar(CLAVE, cola.slice(-MAX_REPORTES_EN_COLA));
  }

  /** Entrega los reportes en orden cronológico y vacía la cola. Devuelve cuántos se enviaron. */
  vaciar(enviar: (r: ReporteUbicacion) => void): number {
    const cola = this.leer().sort((a, b) => a.fecha.localeCompare(b.fecha));
    cola.forEach(enviar);
    this.almacen.borrar(CLAVE);
    return cola.length;
  }
}
