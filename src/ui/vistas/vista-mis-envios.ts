import type { Envio } from '../../dominio';
import { Vista } from '../vista';
import { el, esc, hora, insignia } from '../utilidades';

/** HU7 · Portal del cliente: sus envíos y consulta por número de guía. */
export class VistaMisEnvios extends Vista {
  get titulo() { return 'Mis envíos'; }

  protected construir(): void {
    this.raiz.innerHTML = `
      <h1>Mis envíos</h1>
      <section class="tarjeta"><form id="form-guia" class="en-linea">
        <label>Número de guía<input id="guia" placeholder="SG-10001"></label>
        <button type="submit" id="consultar">Consultar</button></form>
        <div id="resultado"></div></section>
      <section class="tarjeta"><h2>Historial de mi empresa</h2><div class="tabla-desliza"><table id="lista">
        <thead><tr><th>Guía</th><th>Destinatario</th><th>Destino</th><th>Estado</th><th></th></tr></thead><tbody></tbody></table></div></section>`;
    el(this.raiz, '#form-guia').addEventListener('submit', (ev) => {
      ev.preventDefault();
      this.consultar(el<HTMLInputElement>(this.raiz, '#guia').value);
    });
    el(this.raiz, '#lista').addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-guia]');
      if (b) { el<HTMLInputElement>(this.raiz, '#guia').value = b.dataset.guia!; this.consultar(b.dataset.guia!); }
    });
    this.actualizar();
  }

  private consultar(guia: string): void {
    const caja = el(this.raiz, '#resultado');
    try {
      caja.innerHTML = this.detalle(this.app.despachos.consultarComoCliente(this.app.usuario!, guia));
    } catch (e) {
      caja.innerHTML = `<p class="error">${esc(e instanceof Error ? e.message : e)}</p>`;
    }
  }

  private detalle(e: Envio): string {
    return `<div class="detalle"><h2>${e.guia} ${insignia(e.estado)}</h2>
      <p>${esc(e.destinatario)} · ${esc(e.destino.nombre)} · ${e.pesoKg} kg${e.placa ? ` · Vehículo ${e.placa}` : ''}</p>
      <ol class="linea-tiempo">${e.historial.map((h) => `<li>${insignia(h.estado)} <small>${h.fecha.toLocaleDateString('es-CO')} ${hora(h.fecha)}</small> ${esc(h.detalle)}</li>`).join('')}</ol></div>`;
  }

  override actualizar(): void {
    const propios = this.app.despachos.deCliente(this.app.usuario!.id);
    el(this.raiz, '#lista tbody').innerHTML = propios.map((e) => `<tr><td><strong>${e.guia}</strong></td><td>${esc(e.destinatario)}</td>
      <td>${esc(e.destino.nombre)}</td><td>${insignia(e.estado)}</td><td><button class="sec" data-guia="${e.guia}">Ver</button></td></tr>`).join('')
      || '<tr><td colspan="5" class="vacio">Su empresa no tiene envíos.</td></tr>';
  }
}
