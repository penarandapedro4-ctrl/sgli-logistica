import { ZONAS } from '../../dominio';
import { CLIENTES_SIMULADOS } from '../../infraestructura';
import { Vista } from '../vista';
import { el, esc, hora, insignia } from '../utilidades';

const nombreCliente = (id: string) => CLIENTES_SIMULADOS.find((c) => c.id === id)?.nombre ?? id;

/** HU5 · Registro y asignación de envíos. */
export class VistaDespachos extends Vista {
  get titulo() { return 'Despachos'; }

  protected construir(): void {
    this.raiz.innerHTML = `
      <h1>Despachos</h1>
      <div class="dos-columnas">
        <section class="tarjeta"><h2>Registrar envío</h2>
          <form id="form-envio" class="formulario">
            <label>Cliente<select id="e-cliente">${CLIENTES_SIMULADOS.map((c) => `<option value="${c.id}">${esc(c.nombre)}</option>`).join('')}</select></label>
            <label>Destinatario<input id="e-dest" required maxlength="60"></label>
            <label>Zona de destino<select id="e-zona">${ZONAS.map((z) => `<option value="${z.id}">${esc(z.nombre)}</option>`).join('')}</select></label>
            <label>Peso (kg)<input id="e-peso" type="number" min="1" max="4000" step="1" required></label>
            <button type="submit" id="registrar">Registrar envío</button>
          </form></section>
        <section class="tarjeta"><h2>Pendientes por asignar</h2><div id="pendientes"></div></section>
      </div>
      <section class="tarjeta"><h2>Envíos activos</h2><div class="tabla-desliza"><table id="activos">
        <thead><tr><th>Guía</th><th>Cliente</th><th>Destino</th><th>Peso</th><th>Vehículo</th><th>Estado</th><th></th></tr></thead><tbody></tbody></table></div></section>`;

    el(this.raiz, '#form-envio').addEventListener('submit', (ev) => {
      ev.preventDefault();
      this.intentar(() => {
        const peso = Number(el<HTMLInputElement>(this.raiz, '#e-peso').value);
        const e = this.app.despachos.registrar(this.app.usuario!, el<HTMLSelectElement>(this.raiz, '#e-cliente').value,
          el<HTMLInputElement>(this.raiz, '#e-dest').value.trim(), el<HTMLSelectElement>(this.raiz, '#e-zona').value, peso);
        (ev.target as HTMLFormElement).reset();
        this.avisar(`Envío ${e.guia} registrado.`);
        this.pintar();
      });
    });
    this.raiz.addEventListener('click', (ev) => {
      const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-accion]');
      if (!b) return;
      const guia = b.dataset.guia!;
      this.intentar(() => {
        if (b.dataset.accion === 'asignar') {
          this.app.despachos.asignar(this.app.usuario!, guia, b.dataset.placa!);
          this.avisar(`Envío ${guia} asignado a ${b.dataset.placa}.`);
        } else if (b.dataset.accion === 'cancelar') {
          const motivo = el<HTMLInputElement>(this.raiz, `#motivo-${guia}`).value;
          this.app.despachos.cancelar(this.app.usuario!, guia, motivo);
          this.avisar(`Envío ${guia} cancelado.`);
        }
        this.pintar();
      });
    });
    this.pintar();
  }

  private pintar(): void {
    const pend = this.app.despachos.pendientes();
    el(this.raiz, '#pendientes').innerHTML = pend.length ? pend.map((e) => {
      const v = this.app.despachos.sugerirVehiculo(e.guia);
      return `<div class="pendiente"><div><strong>${e.guia}</strong> · ${esc(nombreCliente(e.clienteId))}<br>
        <small>${esc(e.destinatario)} · ${esc(e.destino.nombre)} · ${e.pesoKg} kg</small></div>
        ${v ? `<div class="sugerido">Sugerido: <strong>${v.placa}</strong> (${esc(v.tipo)}, ${v.capacidadKg} kg)
          <button data-accion="asignar" data-guia="${e.guia}" data-placa="${v.placa}">Asignar</button></div>`
          : '<div class="error">Sin vehículo disponible con capacidad suficiente.</div>'}
        <div class="cancelar"><input id="motivo-${e.guia}" placeholder="Motivo"><button class="sec" data-accion="cancelar" data-guia="${e.guia}">Cancelar</button></div></div>`;
    }).join('') : '<p class="vacio">No hay envíos pendientes.</p>';
    const activos = this.app.despachos.todos().filter((e) => e.activo && e.estado !== 'registrado');
    el(this.raiz, '#activos tbody').innerHTML = activos.map((e) => `<tr>
      <td><strong>${e.guia}</strong></td><td>${esc(nombreCliente(e.clienteId))}</td><td>${esc(e.destino.nombre)}</td><td>${e.pesoKg} kg</td>
      <td>${e.placa ?? ''}</td><td>${insignia(e.estado)} <small>${hora(e.historial.at(-1)!.fecha)}</small></td>
      <td>${e.estado === 'asignado' ? `<input id="motivo-${e.guia}" placeholder="Motivo" class="corto"><button class="sec" data-accion="cancelar" data-guia="${e.guia}">Cancelar</button>` : ''}</td></tr>`).join('');
  }
}
