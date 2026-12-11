import { AccesoDenegado } from './errores';

export type Rol = 'administrador' | 'conductor' | 'cliente';

/** Acciones del sistema que se autorizan por rol. */
export type Permiso =
  | 'ver-flota' | 'gestionar-despachos' | 'ver-indicadores'
  | 'reportar-ubicacion' | 'ver-mis-envios';

/** Usuario del sistema. Cada rol es una subclase que define sus permisos. */
export abstract class Usuario {
  constructor(
    readonly id: string,
    readonly nombre: string,
    readonly correo: string,
    private readonly claveResumen: string,
  ) {}

  abstract get rol(): Rol;
  protected abstract get permisos(): readonly Permiso[];
  /** Ruta a la que llega el usuario después de iniciar sesión. */
  abstract get inicio(): string;

  puede(permiso: Permiso): boolean {
    return this.permisos.includes(permiso);
  }

  exigir(permiso: Permiso): void {
    if (!this.puede(permiso)) throw new AccesoDenegado(`El rol ${this.rol} no puede realizar esta acción.`);
  }

  claveCoincide(resumen: string): boolean {
    return this.claveResumen === resumen;
  }
}

export class Administrador extends Usuario {
  get rol(): Rol { return 'administrador'; }
  protected get permisos(): readonly Permiso[] { return ['ver-flota', 'gestionar-despachos', 'ver-indicadores']; }
  get inicio() { return '#panel'; }
}

export class Conductor extends Usuario {
  constructor(id: string, nombre: string, correo: string, clave: string, readonly placaAsignada: string) {
    super(id, nombre, correo, clave);
  }
  get rol(): Rol { return 'conductor'; }
  protected get permisos(): readonly Permiso[] { return ['reportar-ubicacion']; }
  get inicio() { return '#conductor'; }
}

export class Cliente extends Usuario {
  constructor(id: string, nombre: string, correo: string, clave: string, readonly empresa: string) {
    super(id, nombre, correo, clave);
  }
  get rol(): Rol { return 'cliente'; }
  protected get permisos(): readonly Permiso[] { return ['ver-mis-envios']; }
  get inicio() { return '#mis-envios'; }
}
