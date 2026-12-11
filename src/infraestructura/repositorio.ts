import { Envio, Ubicacion, Vehiculo, zonaPorId, type EstadoEnvio, type EstadoOperativo, type TipoVehiculo } from '../dominio';
import type { Almacenamiento } from './almacenamiento';

interface VehiculoGuardado { placa: string; tipo: TipoVehiculo; capacidadKg: number; conductor: string; lat: number; lng: number; estado: EstadoOperativo; ultimoReporte: string; envio: string | null }
interface EventoGuardado { estado: EstadoEnvio; fecha: string; detalle: string }
interface EnvioGuardado { guia: string; clienteId: string; destinatario: string; destino: string; pesoKg: number; placa: string | null; historial: EventoGuardado[] }

const CLAVE = 'estado';

/**
 * Guarda y recupera la flota y los envíos. Para reconstruir un envío se reproducen sus eventos,
 * así el objeto recuperado pasa por las mismas reglas de transición que el original.
 */
export class RepositorioLogistico {
  constructor(private readonly almacen: Almacenamiento) {}

  guardar(vehiculos: readonly Vehiculo[], envios: readonly Envio[]): void {
    const pesoDe = new Map(envios.map((e) => [e.guia, e.pesoKg]));
    this.almacen.guardar(CLAVE, {
      vehiculos: vehiculos.map((v): VehiculoGuardado => ({
        placa: v.placa, tipo: v.tipo, capacidadKg: v.capacidadKg, conductor: v.conductor,
        lat: v.ubicacion.lat, lng: v.ubicacion.lng, estado: v.estado, ultimoReporte: v.ultimoReporte.toISOString(),
        envio: v.envioActual && pesoDe.has(v.envioActual) ? v.envioActual : null,
      })),
      envios: envios.map((e): EnvioGuardado => ({
        guia: e.guia, clienteId: e.clienteId, destinatario: e.destinatario, destino: e.destino.id, pesoKg: e.pesoKg, placa: e.placa,
        historial: e.historial.map((h) => ({ estado: h.estado, fecha: h.fecha.toISOString(), detalle: h.detalle })),
      })),
    });
  }

  cargar(): { vehiculos: Vehiculo[]; envios: Envio[] } | null {
    const datos = this.almacen.leer<{ vehiculos: VehiculoGuardado[]; envios: EnvioGuardado[] }>(CLAVE);
    if (!datos) return null;
    const envios = datos.envios.map((g) => {
      const [inicio, ...resto] = g.historial;
      const e = new Envio(g.guia, g.clienteId, g.destinatario, zonaPorId(g.destino), g.pesoKg, new Date(inicio.fecha));
      for (const h of resto) {
        const f = new Date(h.fecha);
        if (h.estado === 'asignado') e.asignar(g.placa ?? '', f);
        else if (h.estado === 'en-transito') e.iniciarTransito(f);
        else if (h.estado === 'entregado') e.entregar(f);
        else if (h.estado === 'cancelado') e.cancelar(h.detalle.replace(/^Cancelado: /, ''), f);
      }
      return e;
    });
    const pesoDe = new Map(envios.map((e) => [e.guia, e.pesoKg]));
    const vehiculos = datos.vehiculos.map((g) => {
      const base: EstadoOperativo = g.estado === 'mantenimiento' ? 'mantenimiento' : 'disponible';
      const v = new Vehiculo(g.placa, g.tipo, g.capacidadKg, g.conductor, new Ubicacion(g.lat, g.lng), base, new Date(g.ultimoReporte));
      if (g.envio && pesoDe.has(g.envio)) v.asignarEnvio(g.envio, pesoDe.get(g.envio)!);
      return v;
    });
    return { vehiculos, envios };
  }

  reiniciar(): void { this.almacen.borrar(CLAVE); }
}
