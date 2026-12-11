/** Contrato de persistencia clave-valor. Permite cambiar el almacenamiento sin tocar los servicios. */
export interface Almacenamiento {
  leer<T>(clave: string): T | null;
  guardar(clave: string, valor: unknown): void;
  borrar(clave: string): void;
}

/** Implementación del navegador: localStorage (persiste aunque se recargue la página). */
export class AlmacenamientoNavegador implements Almacenamiento {
  constructor(private readonly prefijo = 'sgli_') {}
  leer<T>(clave: string): T | null {
    try {
      const v = localStorage.getItem(this.prefijo + clave);
      return v === null ? null : (JSON.parse(v) as T);
    } catch { return null; }
  }
  guardar(clave: string, valor: unknown): void {
    try { localStorage.setItem(this.prefijo + clave, JSON.stringify(valor)); } catch { /* almacenamiento lleno o bloqueado */ }
  }
  borrar(clave: string): void {
    try { localStorage.removeItem(this.prefijo + clave); } catch { /* sin acceso */ }
  }
}

/** Implementación en memoria, usada en las pruebas automatizadas. */
export class AlmacenamientoMemoria implements Almacenamiento {
  private readonly datos = new Map<string, string>();
  leer<T>(clave: string): T | null {
    const v = this.datos.get(clave);
    return v === undefined ? null : (JSON.parse(v) as T);
  }
  guardar(clave: string, valor: unknown): void { this.datos.set(clave, JSON.stringify(valor)); }
  borrar(clave: string): void { this.datos.delete(clave); }
}
