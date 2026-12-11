import { AccesoDenegado, BODEGA, Envio, NoEncontrado, ReglaIncumplida, zonaPorId, type Usuario, type Vehiculo } from '../dominio';
import type { ServicioFlota } from './flota';

/** Registro, asignación y seguimiento de envíos. */
export class ServicioDespachos {
  private consecutivo: number;

  constructor(private readonly envios: Envio[], private readonly flota: ServicioFlota, private readonly alCambiar: () => void = () => {}) {
    this.consecutivo = Math.max(10000, ...envios.map((e) => Number(e.guia.slice(3)))) + 1;
  }

  todos(): readonly Envio[] { return this.envios; }

  consultar(guia: string): Envio {
    const normal = guia.trim().toUpperCase();
    if (!/^SG-\d{5}$/.test(normal)) throw new ReglaIncumplida('Formato de guía inválido. Use SG- seguido de 5 dígitos (ej.: SG-10001).');
    const e = this.envios.find((x) => x.guia === normal);
    if (!e) throw new NoEncontrado(`No existe un envío con la guía ${normal}.`);
    return e;
  }

  /** Consulta para el portal del cliente: solo puede ver las guías de su empresa. */
  consultarComoCliente(usuario: Usuario, guia: string): Envio {
    usuario.exigir('ver-mis-envios');
    const e = this.consultar(guia);
    if (e.clienteId !== usuario.id) throw new AccesoDenegado('La guía consultada no pertenece a su cuenta.');
    return e;
  }

  pendientes(): Envio[] { return this.envios.filter((e) => e.estado === 'registrado'); }

  deCliente(clienteId: string): Envio[] { return this.envios.filter((e) => e.clienteId === clienteId); }

  delVehiculo(placa: string): Envio | undefined { return this.envios.find((e) => e.placa === placa && e.activo); }

  registrar(usuario: Usuario, clienteId: string, destinatario: string, zonaId: string, pesoKg: number): Envio {
    usuario.exigir('gestionar-despachos');
    const e = new Envio(`SG-${this.consecutivo++}`, clienteId, destinatario, zonaPorId(zonaId), pesoKg);
    this.envios.push(e);
    this.alCambiar();
    return e;
  }

  /** Sugiere el vehículo disponible con capacidad suficiente más cercano a la bodega. */
  sugerirVehiculo(guia: string, ahora = new Date()): Vehiculo | null {
    const e = this.consultar(guia);
    const candidatos = this.flota.todos()
      .filter((v) => v.puedeCargar(e.pesoKg) && v.tieneSenal(ahora))
      .sort((a, b) => a.ubicacion.distanciaKm(BODEGA.centro) - b.ubicacion.distanciaKm(BODEGA.centro) || a.capacidadKg - b.capacidadKg);
    return candidatos[0] ?? null;
  }

  asignar(usuario: Usuario, guia: string, placa: string): void {
    usuario.exigir('gestionar-despachos');
    const e = this.consultar(guia);
    const v = this.flota.buscar(placa);
    if (!v) throw new NoEncontrado(`No existe el vehículo ${placa}.`);
    if (e.estado !== 'registrado') throw new ReglaIncumplida(`El envío ${guia} ya fue ${e.estado}.`);
    v.asignarEnvio(e.guia, e.pesoKg); // valida disponibilidad y capacidad antes de cambiar el envío
    e.asignar(v.placa);
    this.alCambiar();
  }

  /** El conductor inicia el recorrido del envío asignado a su vehículo. */
  iniciarRecorrido(conductor: Usuario & { placaAsignada: string }): Envio {
    conductor.exigir('reportar-ubicacion');
    const e = this.delVehiculo(conductor.placaAsignada);
    if (!e) throw new ReglaIncumplida('No tiene envíos asignados.');
    e.iniciarTransito();
    this.alCambiar();
    return e;
  }

  /** El conductor confirma la entrega; el vehículo queda disponible. */
  confirmarEntrega(conductor: Usuario & { placaAsignada: string }): Envio {
    conductor.exigir('reportar-ubicacion');
    const e = this.delVehiculo(conductor.placaAsignada);
    if (!e) throw new ReglaIncumplida('No tiene envíos en curso.');
    e.entregar();
    this.flota.buscar(conductor.placaAsignada)?.liberar();
    this.alCambiar();
    return e;
  }

  cancelar(usuario: Usuario, guia: string, motivo: string): void {
    usuario.exigir('gestionar-despachos');
    const e = this.consultar(guia);
    if (!motivo.trim()) throw new ReglaIncumplida('Indique el motivo de la cancelación.');
    const placa = e.placa;
    e.cancelar(motivo);
    if (placa) this.flota.buscar(placa)?.liberar();
    this.alCambiar();
  }
}
