import { ReglaIncumplida } from './errores';
import { Zona } from './zona';

export type EstadoEnvio = 'registrado' | 'asignado' | 'en-transito' | 'entregado' | 'cancelado';

export interface EventoEnvio { estado: EstadoEnvio; fecha: Date; detalle: string }

/** Transiciones válidas del ciclo de vida de un envío. */
const TRANSICIONES: Record<EstadoEnvio, readonly EstadoEnvio[]> = {
  'registrado': ['asignado', 'cancelado'],
  'asignado': ['en-transito', 'cancelado'],
  'en-transito': ['entregado'],
  'entregado': [],
  'cancelado': [],
};

/** Envío (despacho) de mercancía con su historial de estados. */
export class Envio {
  private _estado: EstadoEnvio = 'registrado';
  private _placa: string | null = null;
  private readonly _historial: EventoEnvio[] = [];

  constructor(
    readonly guia: string,
    readonly clienteId: string,
    readonly destinatario: string,
    readonly destino: Zona,
    readonly pesoKg: number,
    creado: Date = new Date(),
  ) {
    if (!/^SG-\d{5}$/.test(guia)) throw new ReglaIncumplida(`Número de guía inválido: ${guia}`);
    if (pesoKg <= 0) throw new ReglaIncumplida('El peso debe ser mayor que cero.');
    if (!destinatario.trim()) throw new ReglaIncumplida('El destinatario es obligatorio.');
    this._historial.push({ estado: 'registrado', fecha: creado, detalle: 'Envío registrado en bodega' });
  }

  get estado(): EstadoEnvio { return this._estado; }
  get placa(): string | null { return this._placa; }
  get historial(): readonly EventoEnvio[] { return this._historial; }
  get activo(): boolean { return this._estado !== 'entregado' && this._estado !== 'cancelado'; }

  private cambiar(nuevo: EstadoEnvio, detalle: string, fecha: Date): void {
    if (!TRANSICIONES[this._estado].includes(nuevo))
      throw new ReglaIncumplida(`Un envío ${this._estado} no puede pasar a ${nuevo}.`);
    this._estado = nuevo;
    this._historial.push({ estado: nuevo, fecha, detalle });
  }

  asignar(placa: string, fecha = new Date()): void {
    this.cambiar('asignado', `Asignado al vehículo ${placa}`, fecha);
    this._placa = placa;
  }

  iniciarTransito(fecha = new Date()): void {
    this.cambiar('en-transito', `En camino a ${this.destino.nombre}`, fecha);
  }

  entregar(fecha = new Date()): void {
    this.cambiar('entregado', `Entregado a ${this.destinatario}`, fecha);
  }

  cancelar(motivo: string, fecha = new Date()): void {
    this.cambiar('cancelado', `Cancelado: ${motivo}`, fecha);
  }
}
