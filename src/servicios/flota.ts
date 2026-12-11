import { zonaDe, type EstadoVisible, type Vehiculo } from '../dominio';

export interface FiltroFlota { estado?: EstadoVisible | 'todos'; zona?: string | 'todas'; texto?: string }

export interface Indicadores {
  total: number; enRuta: number; disponibles: number; mantenimiento: number; sinSenal: number;
  /** Porcentaje de la flota operativa (sin mantenimiento) que está en ruta. */
  ocupacion: number;
}

/** Consultas sobre la flota: filtros e indicadores del panel administrativo. */
export class ServicioFlota {
  constructor(private readonly vehiculos: Vehiculo[]) {}

  todos(): readonly Vehiculo[] { return this.vehiculos; }

  buscar(placa: string): Vehiculo | undefined { return this.vehiculos.find((v) => v.placa === placa); }

  filtrar(f: FiltroFlota, ahora = new Date()): Vehiculo[] {
    const texto = f.texto?.trim().toUpperCase() ?? '';
    return this.vehiculos.filter((v) =>
      (!f.estado || f.estado === 'todos' || v.estadoVisible(ahora) === f.estado) &&
      (!f.zona || f.zona === 'todas' || zonaDe(v.ubicacion).id === f.zona) &&
      (!texto || v.placa.includes(texto) || v.conductor.toUpperCase().includes(texto)));
  }

  indicadores(ahora = new Date()): Indicadores {
    const cuenta = (e: EstadoVisible) => this.vehiculos.filter((v) => v.estadoVisible(ahora) === e).length;
    const enRuta = cuenta('en-ruta');
    const sinSenal = cuenta('sin-senal');
    const mantenimiento = cuenta('mantenimiento');
    const operativos = this.vehiculos.length - mantenimiento;
    return {
      total: this.vehiculos.length, enRuta, disponibles: cuenta('disponible'), mantenimiento, sinSenal,
      ocupacion: operativos ? Math.round(((enRuta + sinSenal) / operativos) * 100) : 0,
    };
  }
}
