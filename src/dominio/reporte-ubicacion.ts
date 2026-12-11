import { Ubicacion } from './ubicacion';

/** Reporte de posición enviado por la aplicación del conductor. */
export interface ReporteUbicacion {
  placa: string;
  lat: number;
  lng: number;
  fecha: string; // ISO 8601, para poder guardarlo en la cola sin conexión
}

export const crearReporte = (placa: string, u: Ubicacion, fecha: Date): ReporteUbicacion =>
  ({ placa, lat: u.lat, lng: u.lng, fecha: fecha.toISOString() });
