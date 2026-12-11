import type { Permiso, Usuario } from '../dominio';
import type { Vista } from './vista';

export interface Ruta { ruta: string; crear: () => Vista; permiso?: Permiso; publica?: boolean }

/** Enrutador por hash (#panel, #conductor...). Aplica el control de acceso de cada ruta. */
export class Enrutador {
  private actual: Vista | null = null;

  constructor(
    private readonly rutas: readonly Ruta[],
    private readonly contenedor: HTMLElement,
    private readonly sesion: () => Usuario | null,
    private readonly alNavegar: (v: Vista) => void,
  ) {
    window.addEventListener('hashchange', () => this.resolver());
  }

  /** Decide la ruta destino: la pedida si está permitida, o la que corresponda según la sesión. */
  destino(hash: string): string {
    const usuario = this.sesion();
    const nombre = hash.replace(/^#/, '').split('/')[0] || '';
    const ruta = this.rutas.find((r) => r.ruta === nombre);
    if (ruta?.publica) return nombre === 'ingreso' && usuario ? usuario.inicio.slice(1) : nombre;
    if (!usuario) return 'ingreso';
    if (!ruta || (ruta.permiso && !usuario.puede(ruta.permiso))) return usuario.inicio.slice(1);
    return nombre;
  }

  resolver(): void {
    const destino = this.destino(location.hash);
    if (location.hash !== `#${destino}`) { location.hash = `#${destino}`; return; }
    this.actual?.desmontar();
    this.actual = this.rutas.find((r) => r.ruta === destino)!.crear();
    this.contenedor.innerHTML = '';
    this.actual.montar(this.contenedor);
    this.alNavegar(this.actual);
  }

  get vistaActual(): Vista | null { return this.actual; }
}
