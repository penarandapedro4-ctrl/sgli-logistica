/** Coordenada geográfica (objeto de valor inmutable). */
export class Ubicacion {
  constructor(readonly lat: number, readonly lng: number) {
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) throw new RangeError('Coordenada fuera de rango');
  }

  /** Distancia en kilómetros con la fórmula del haversine. */
  distanciaKm(otra: Ubicacion): number {
    const rad = (g: number) => (g * Math.PI) / 180;
    const dLat = rad(otra.lat - this.lat);
    const dLng = rad(otra.lng - this.lng);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(this.lat)) * Math.cos(rad(otra.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.sqrt(a));
  }

  /** Punto que avanza desde esta ubicación hacia el destino una distancia máxima en kilómetros. */
  avanzarHacia(destino: Ubicacion, km: number): Ubicacion {
    const total = this.distanciaKm(destino);
    if (total <= km || total === 0) return destino;
    const f = km / total;
    return new Ubicacion(this.lat + (destino.lat - this.lat) * f, this.lng + (destino.lng - this.lng) * f);
  }

  equals(otra: Ubicacion): boolean {
    return Math.abs(this.lat - otra.lat) < 1e-9 && Math.abs(this.lng - otra.lng) < 1e-9;
  }
}
