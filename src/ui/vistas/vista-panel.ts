import { BODEGA, ZONAS, zonaDe, type EstadoVisible } from '../../dominio';
import type { FiltroFlota } from '../../servicios';
import { MapaFlota } from '../mapa';
import { Vista } from '../vista';
import { el, esc, haceCuanto, insignia } from '../utilidades';

/** HU2, HU3 y HU4 · Indicadores, filtros y rastreo de la flota. */
export class VistaPanel extends Vista {
  private readonly mapa = new MapaFlota();
  private filtro: FiltroFlota = { estado: 'todos', zona: 'todas', texto: '' };
  private seleccionada: string | undefined;

  get titulo() { return 'Panel de flota'; }

  protected construir(): void {
    this.raiz.innerHTML = `
      <h1>Panel de flota</h1>
      <section id="indicadores" class="indicadores"></section>
      <section id="alertas"></section>
      <section class="tarjeta filtros">
        <label>Estado<select id="f-estado">
          <option value="todos">Todos</option><option value="disponible">Disponible</option><option value="en-ruta">En ruta</option>
          <option value="sin-senal">Sin señal</option><option value="mantenimiento">Mantenimiento</option></select></label>
        <label>Zona<select id="f-zona"><option value="todas">Todas</option>
          ${[BODEGA, ...ZONAS].map((z) => `<option value="${z.id}">${esc(z.nombre)}</option>`).join('')}</select></label>
        <label>Placa o conductor<input id="f-texto" type="search" placeholder="Ej.: TLN105"></label>
        <span id="conteo" class="conteo"></span>
      </section>
      <div class="dos-columnas">
        <section class="tarjeta"><h2>Mapa (posiciones simuladas)</h2><div id="mapa"></div>
          <p class="leyenda"><i class="p disponible"></i>Disponible <i class="p en-ruta"></i>En ruta <i class="p sin-senal"></i>Sin señal <i class="p mantenimiento"></i>Mantenimiento</p></section>
        <section class="tarjeta"><h2>Vehículos</h2><div class="tabla-desliza"><table id="tabla">
          <thead><tr><th>Placa</th><th>Tipo</th><th>Conductor</th><th>Zona</th><th>Estado</th><th>Último reporte</th></tr></thead><tbody></tbody></table></div></section>
      </div>`;
    const leer = () => {
      this.filtro = {
        estado: el<HTMLSelectElement>(this.raiz, '#f-estado').value as EstadoVisible | 'todos',
        zona: el<HTMLSelectElement>(this.raiz, '#f-zona').value,
        texto: el<HTMLInputElement>(this.raiz, '#f-texto').value,
      };
      this.actualizar();
    };
    ['#f-estado', '#f-zona'].forEach((s) => el(this.raiz, s).addEventListener('change', leer));
    el(this.raiz, '#f-texto').addEventListener('input', leer);
    el(this.raiz, '#tabla').addEventListener('click', (ev) => {
      const fila = (ev.target as HTMLElement).closest<HTMLTableRowElement>('tr[data-placa]');
      if (fila) { this.seleccionada = fila.dataset.placa; this.actualizar(); }
    });
    this.actualizar();
  }

  override actualizar(): void {
    const ahora = new Date();
    const i = this.app.flota.indicadores(ahora);
    el(this.raiz, '#indicadores').innerHTML = [
      ['Total flota', i.total, ''], ['En ruta', i.enRuta, 'en-ruta'], ['Disponibles', i.disponibles, 'disponible'],
      ['Sin señal', i.sinSenal, 'sin-senal'], ['Mantenimiento', i.mantenimiento, 'mantenimiento'], ['Ocupación', `${i.ocupacion} %`, ''],
    ].map(([t, v, c]) => `<div class="indicador ${c}"><span>${t}</span><strong>${v}</strong></div>`).join('');
    const perdidos = this.app.flota.filtrar({ estado: 'sin-senal' }, ahora);
    el(this.raiz, '#alertas').innerHTML = perdidos.length
      ? `<div class="alerta">⚠ ${perdidos.length} vehículo(s) sin reportar GPS hace más de 2 minutos: ${perdidos.map((v) => `<strong>${esc(v.placa)}</strong> (${haceCuanto(v.ultimoReporte, ahora)})`).join(', ')}</div>`
      : '';
    const lista = this.app.flota.filtrar(this.filtro, ahora);
    el(this.raiz, '#conteo').textContent = `${lista.length} de ${i.total} vehículos`;
    el(this.raiz, '#mapa').innerHTML = this.mapa.dibujar(lista, ahora, this.seleccionada);
    el(this.raiz, '#tabla tbody').innerHTML = lista.map((v) => `
      <tr data-placa="${esc(v.placa)}" class="${v.placa === this.seleccionada ? 'sel' : ''}">
        <td><strong>${esc(v.placa)}</strong></td><td>${esc(v.tipo)}</td><td>${esc(v.conductor)}</td>
        <td>${esc(zonaDe(v.ubicacion).nombre)}</td><td>${insignia(v.estadoVisible(ahora))}</td><td>${haceCuanto(v.ultimoReporte, ahora)}</td></tr>`).join('')
      || '<tr><td colspan="6" class="vacio">Ningún vehículo cumple el filtro.</td></tr>';
  }
}
