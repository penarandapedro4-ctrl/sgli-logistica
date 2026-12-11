import { ReglaIncumplida } from './errores';
import { Ubicacion } from './ubicacion';

export type EstadoOperativo = 'disponible' | 'en-ruta' | 'mantenimiento';
/** Estado que ve el usuario: el operativo, o "sin-senal" si el GPS dejó de reportar. */
export type EstadoVisible = EstadoOperativo | 'sin-senal';

export type TipoVehiculo = 'Camioneta' | 'Furgón' | 'Camión';

/** Minutos sin reportes a partir de los cuales se considera que el vehículo perdió la señal. */
export const MINUTOS_SIN_SENAL = 2;

/** Vehículo de la flota con su posición GPS y su estado operativo. */
export class Vehiculo {
  private _estado: EstadoOperativo;
  private _ubicacion: Ubicacion;
  private _ultimoReporte: Date;
  private _envioActual: string | null = null;

  constructor(
    readonly placa: string,
    readonly tipo: TipoVehiculo,
    readonly capacidadKg: number,
    readonly conductor: string,
    ubicacion: Ubicacion,
    estado: EstadoOperativo = 'disponible',
    ultimoReporte: Date = new Date(),
  ) {
    if (!/^[A-Z]{3}\d{3}$/.test(placa)) throw new ReglaIncumplida(`Placa inválida: ${placa}`);
    if (capacidadKg <= 0) throw new ReglaIncumplida('La capacidad debe ser mayor que cero.');
    this._estado = estado;
    this._ubicacion = ubicacion;
    this._ultimoReporte = ultimoReporte;
  }

  get estado(): EstadoOperativo { return this._estado; }
  get ubicacion(): Ubicacion { return this._ubicacion; }
  get ultimoReporte(): Date { return this._ultimoReporte; }
  get envioActual(): string | null { return this._envioActual; }

  tieneSenal(ahora = new Date()): boolean {
    return ahora.getTime() - this._ultimoReporte.getTime() < MINUTOS_SIN_SENAL * 60_000;
  }

  estadoVisible(ahora = new Date()): EstadoVisible {
    return this._estado !== 'mantenimiento' && !this.tieneSenal(ahora) ? 'sin-senal' : this._estado;
  }

  puedeCargar(pesoKg: number): boolean {
    return this._estado === 'disponible' && pesoKg <= this.capacidadKg;
  }

  /** Registra un reporte GPS. Los reportes más antiguos que el último se ignoran. */
  registrarUbicacion(u: Ubicacion, fecha: Date): boolean {
    if (fecha < this._ultimoReporte) return false;
    this._ubicacion = u;
    this._ultimoReporte = fecha;
    return true;
  }

  asignarEnvio(guia: string, pesoKg: number): void {
    if (this._estado !== 'disponible') throw new ReglaIncumplida(`El vehículo ${this.placa} no está disponible.`);
    if (pesoKg > this.capacidadKg) throw new ReglaIncumplida(`El envío (${pesoKg} kg) supera la capacidad de ${this.placa} (${this.capacidadKg} kg).`);
    this._envioActual = guia;
    this._estado = 'en-ruta';
  }

  liberar(): void {
    this._envioActual = null;
    if (this._estado === 'en-ruta') this._estado = 'disponible';
  }

  enviarAMantenimiento(): void {
    if (this._estado === 'en-ruta') throw new ReglaIncumplida('No se puede enviar a mantenimiento un vehículo en ruta.');
    this._estado = 'mantenimiento';
  }
}
