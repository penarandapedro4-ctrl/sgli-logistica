import { crearReporte, Ubicacion, type ReporteUbicacion } from '../dominio';
import type { ColaSinConexion } from '../infraestructura/cola-sin-conexion';
import type { ConexionRed } from '../infraestructura/red';
import type { ProveedorGPS } from '../infraestructura/simulador-gps';
import type { ServicioDespachos } from './despachos';
import type { ServicioFlota } from './flota';

export interface ResultadoReporte { enviado: boolean; pendientes: number }

/**
 * Rastreo en tiempo real. Cada ciclo pide posiciones al proveedor GPS; los reportes del conductor
 * pasan por la cola sin conexión cuando no hay red y se sincronizan al recuperarla.
 */
export class ServicioRastreo {
  /** Vehículos cuya posición la reporta el conductor a mano (no el simulador). */
  private readonly manuales = new Set<string>();

  constructor(
    private readonly flota: ServicioFlota,
    private readonly despachos: ServicioDespachos,
    private readonly gps: ProveedorGPS,
    private readonly cola: ColaSinConexion,
    private readonly red: ConexionRed,
    private readonly alCambiar: () => void = () => {},
  ) {
    red.alCambiar((enLinea) => { if (enLinea) this.sincronizar(); });
  }

  controlarManualmente(placa: string): void { this.manuales.add(placa); }

  /** Un ciclo de actualización (en el prototipo se ejecuta cada 2 segundos). */
  ciclo(ahora = new Date()): number {
    let actualizados = 0;
    for (const v of this.flota.todos()) {
      if (v.estado === 'mantenimiento') continue;
      if (this.manuales.has(v.placa)) {
        // R3: señal de vida del teléfono del conductor mientras tenga red
        if (this.red.enLinea && v.registrarUbicacion(v.ubicacion, ahora)) actualizados++;
        continue;
      }
      const envio = this.despachos.delVehiculo(v.placa);
      const destino = envio?.estado === 'en-transito' ? envio.destino.centro : null;
      const pos = this.gps.siguientePosicion(v, destino);
      if (pos && v.registrarUbicacion(pos, ahora)) actualizados++;
    }
    this.alCambiar();
    return actualizados;
  }

  /** Reporte enviado desde la aplicación del conductor. */
  reportar(placa: string, u: Ubicacion, fecha = new Date()): ResultadoReporte {
    const r = crearReporte(placa, u, fecha);
    if (!this.red.enLinea) {
      this.cola.encolar(r);
      return { enviado: false, pendientes: this.cola.pendientes };
    }
    this.aplicar(r);
    return { enviado: true, pendientes: this.cola.pendientes };
  }

  sincronizar(): number {
    if (!this.red.enLinea) return 0;
    const n = this.cola.vaciar((r) => this.aplicar(r));
    this.alCambiar();
    return n;
  }

  get pendientes(): number { return this.cola.pendientes; }

  private aplicar(r: ReporteUbicacion): void {
    this.flota.buscar(r.placa)?.registrarUbicacion(new Ubicacion(r.lat, r.lng), new Date(r.fecha));
    this.alCambiar();
  }
}
