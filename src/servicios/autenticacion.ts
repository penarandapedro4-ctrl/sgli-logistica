import { AccesoDenegado, type Usuario } from '../dominio';
import type { Almacenamiento } from '../infraestructura/almacenamiento';
import { resumenSha256 } from '../infraestructura/resumen';

const CLAVE_SESION = 'sesion';
export const MAX_INTENTOS = 5;

/** Inicio y cierre de sesión. Bloquea la cuenta en esta sesión del navegador tras 5 intentos fallidos. */
export class ServicioAutenticacion {
  private readonly intentos = new Map<string, number>();

  constructor(private readonly usuarios: readonly Usuario[], private readonly almacen: Almacenamiento) {}

  async iniciarSesion(correo: string, clave: string): Promise<Usuario> {
    const correoNormal = correo.trim().toLowerCase();
    if ((this.intentos.get(correoNormal) ?? 0) >= MAX_INTENTOS)
      throw new AccesoDenegado('Cuenta bloqueada por intentos fallidos. Contacte al administrador.');
    const usuario = this.usuarios.find((u) => u.correo === correoNormal);
    if (!usuario || !usuario.claveCoincide(await resumenSha256(clave))) {
      this.intentos.set(correoNormal, (this.intentos.get(correoNormal) ?? 0) + 1);
      throw new AccesoDenegado('Correo o contraseña incorrectos.');
    }
    this.intentos.delete(correoNormal);
    this.almacen.guardar(CLAVE_SESION, usuario.id);
    return usuario;
  }

  sesionActual(): Usuario | null {
    const id = this.almacen.leer<string>(CLAVE_SESION);
    return this.usuarios.find((u) => u.id === id) ?? null;
  }

  cerrarSesion(): void { this.almacen.borrar(CLAVE_SESION); }
}
