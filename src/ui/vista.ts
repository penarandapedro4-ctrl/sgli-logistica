import type { Aplicacion } from '../aplicacion';

/** Pantalla del prototipo. Cada ruta tiene una subclase que dibuja su contenido. */
export abstract class Vista {
  protected raiz!: HTMLElement;

  constructor(protected readonly app: Aplicacion) {}

  /** Título que se muestra en la barra superior. */
  abstract get titulo(): string;
  /** Construye el contenido de la vista dentro del contenedor. */
  protected abstract construir(): void;

  montar(contenedor: HTMLElement): void {
    this.raiz = contenedor;
    this.construir();
  }

  /** Refresca las partes que cambian con el tiempo (mapa, indicadores). Por defecto no hace nada. */
  actualizar(): void {}

  /** Libera recursos al salir de la vista. */
  desmontar(): void {}

  protected avisar(mensaje: string, tipo: 'ok' | 'error' = 'ok'): void {
    this.app.notificar(mensaje, tipo);
  }

  /** Ejecuta una acción y muestra el error del negocio como aviso en lugar de romper la pantalla. */
  protected intentar(accion: () => void): void {
    try { accion(); } catch (e) { this.avisar(e instanceof Error ? e.message : String(e), 'error'); }
  }
}
