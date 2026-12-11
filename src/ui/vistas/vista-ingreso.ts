import { Vista } from '../vista';
import { el } from '../utilidades';

/** HU1 · Inicio de sesión por rol. */
export class VistaIngreso extends Vista {
  get titulo() { return 'Ingreso'; }

  protected construir(): void {
    this.raiz.innerHTML = `
      <section class="tarjeta ingreso">
        <h1>Ingreso al sistema</h1>
        <form id="form-ingreso" novalidate>
          <label>Correo<input id="correo" type="email" autocomplete="username" required></label>
          <label>Contraseña<input id="clave" type="password" autocomplete="current-password" required></label>
          <button type="submit" id="entrar">Ingresar</button>
          <p id="error" class="error" role="alert"></p>
        </form>
        <details class="demo"><summary>Cuentas de prueba (simuladas)</summary>
          <table><tr><th>Rol</th><th>Correo</th><th>Contraseña</th></tr>
          <tr><td>Administrador</td><td>admin@logistica.com</td><td>Admin2026*</td></tr>
          <tr><td>Conductor (TLN101)</td><td>conductor1@logistica.com</td><td>Driver2026*</td></tr>
          <tr><td>Cliente</td><td>cliente@logistica.com</td><td>Cliente2026*</td></tr></table>
        </details>
      </section>`;
    const form = el<HTMLFormElement>(this.raiz, '#form-ingreso');
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const correo = el<HTMLInputElement>(form, '#correo').value;
      const clave = el<HTMLInputElement>(form, '#clave').value;
      const error = el(form, '#error');
      if (!correo.trim() || !clave) { error.textContent = 'Escriba el correo y la contraseña.'; return; }
      try {
        const u = await this.app.auth.iniciarSesion(correo, clave);
        this.app.irA(u.inicio);
      } catch (e) {
        error.textContent = e instanceof Error ? e.message : String(e);
      }
    });
  }
}
