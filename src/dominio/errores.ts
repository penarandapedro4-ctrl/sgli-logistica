/** Error base de las reglas del negocio logístico. Las vistas muestran su mensaje al usuario. */
export abstract class ErrorNegocio extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = new.target.name;
  }
}

/** Se intentó una operación que una regla del negocio no permite. */
export class ReglaIncumplida extends ErrorNegocio {}

/** El usuario no tiene permiso para la operación. */
export class AccesoDenegado extends ErrorNegocio {}

/** No existe el registro solicitado (vehículo, envío, usuario). */
export class NoEncontrado extends ErrorNegocio {}
