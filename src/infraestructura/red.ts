/** Estado de la conexión del dispositivo del conductor. En el prototipo se activa y desactiva a mano. */
export class ConexionRed {
  private _enLinea = true;
  private readonly oyentes: Array<(enLinea: boolean) => void> = [];

  get enLinea(): boolean { return this._enLinea; }

  cambiar(enLinea: boolean): void {
    if (enLinea === this._enLinea) return;
    this._enLinea = enLinea;
    this.oyentes.forEach((f) => f(enLinea));
  }

  alCambiar(f: (enLinea: boolean) => void): void { this.oyentes.push(f); }
}
