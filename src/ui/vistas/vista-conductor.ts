import { Conductor, type Vehiculo } from '../../dominio';
import { Vista } from '../vista';
import { el, esc, haceCuanto, insignia } from '../utilidades';

/** HU6 · Aplicación del conductor: recorrido, reporte de ubicación y funcionamiento sin conexión. */
export class VistaConductor extends Vista {
  get titulo() { return 'Mi ruta'; }

  private get conductor(): Conductor { return this.app.usuario as Conductor; }
  private get vehiculo(): Vehiculo { return this.app.flota.buscar(this.conductor.placaAsignada)!; }

  protected construir(): void {
    this.raiz.innerHTML = `
      <h1>Mi ruta</h1>
      <section class="tarjeta movil">
        <div id="vehiculo"></div>
        <div id="envio"></div>
        <div class="acciones">
          <button id="iniciar">Iniciar recorrido</button>
          <button id="reportar">Reportar ubicación</button>
          <button id="entregar">Confirmar entrega</button>
        </div>
        <label class="interruptor"><input type="checkbox" id="sin-red"> Simular pérdida de señal (modo sin conexión)</label>
        <p id="estado-red"></p>
      </section>`;
    el(this.raiz, '#iniciar').addEventListener('click', () => this.intentar(() => {
      const e = this.app.despachos.iniciarRecorrido(this.conductor);
      this.avisar(`Recorrido del envío ${e.guia} iniciado.`); this.actualizar();
    }));
    el(this.raiz, '#entregar').addEventListener('click', () => this.intentar(() => {
      const e = this.app.despachos.confirmarEntrega(this.conductor);
      this.avisar(`Entrega del envío ${e.guia} confirmada.`); this.actualizar();
    }));
    el(this.raiz, '#reportar').addEventListener('click', () => this.intentar(() => {
      const envio = this.app.despachos.delVehiculo(this.vehiculo.placa);
      const destino = envio?.estado === 'en-transito' ? envio.destino.centro : null;
      const pos = destino ? this.vehiculo.ubicacion.avanzarHacia(destino, 0.6) : this.vehiculo.ubicacion;
      const r = this.app.rastreo.reportar(this.vehiculo.placa, pos);
      this.avisar(r.enviado ? 'Ubicación enviada a la central.' : `Sin señal: ubicación guardada en el teléfono (${r.pendientes} pendiente(s)).`, r.enviado ? 'ok' : 'error');
      this.actualizar();
    }));
    el<HTMLInputElement>(this.raiz, '#sin-red').addEventListener('change', (ev) => {
      const sinRed = (ev.target as HTMLInputElement).checked;
      const pendientes = this.app.rastreo.pendientes;
      this.app.red.cambiar(!sinRed);
      if (!sinRed && pendientes) this.avisar(`Señal recuperada: ${pendientes} reporte(s) sincronizados.`);
      this.actualizar();
    });
    el<HTMLInputElement>(this.raiz, '#sin-red').checked = !this.app.red.enLinea;
    this.actualizar();
  }

  override actualizar(): void {
    const v = this.vehiculo;
    const ahora = new Date();
    el(this.raiz, '#vehiculo').innerHTML = `<h2>${esc(v.placa)} · ${esc(v.tipo)}</h2>
      <p>${insignia(v.estadoVisible(ahora))} Último reporte recibido por la central: ${haceCuanto(v.ultimoReporte, ahora)}</p>`;
    const e = this.app.despachos.delVehiculo(v.placa);
    el(this.raiz, '#envio').innerHTML = e
      ? `<div class="envio-actual"><strong>${e.guia}</strong> ${insignia(e.estado)}<br>${esc(e.destinatario)} · ${esc(e.destino.nombre)} · ${e.pesoKg} kg
         <br><small>Distancia aproximada: ${v.ubicacion.distanciaKm(e.destino.centro).toFixed(1)} km</small></div>`
      : '<p class="vacio">No tiene envíos asignados.</p>';
    el<HTMLButtonElement>(this.raiz, '#iniciar').disabled = e?.estado !== 'asignado';
    el<HTMLButtonElement>(this.raiz, '#entregar').disabled = e?.estado !== 'en-transito';
    const enLinea = this.app.red.enLinea;
    el(this.raiz, '#estado-red').innerHTML = enLinea
      ? '<span class="ok">● En línea</span>'
      : `<span class="error">● Sin conexión</span> · ${this.app.rastreo.pendientes} reporte(s) en cola local`;
  }
}
