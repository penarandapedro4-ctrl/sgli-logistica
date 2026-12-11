import { BODEGA, ZONAS, type Ubicacion, type Vehiculo } from '../dominio';
import { esc } from './utilidades';

const LIMITES = { latMin: 7.815, latMax: 7.94, lngMin: -72.56, lngMax: -72.455 };
const ANCHO = 640, ALTO = 470;

/** Mapa esquemático del área metropolitana de Cúcuta dibujado en SVG (sin servicios externos). */
export class MapaFlota {
  private punto(u: Ubicacion): [number, number] {
    const x = ((u.lng - LIMITES.lngMin) / (LIMITES.lngMax - LIMITES.lngMin)) * ANCHO;
    const y = ((LIMITES.latMax - u.lat) / (LIMITES.latMax - LIMITES.latMin)) * ALTO;
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
  }

  dibujar(vehiculos: readonly Vehiculo[], ahora = new Date(), resaltar?: string): string {
    const zonas = ZONAS.map((z) => {
      const [x, y] = this.punto(z.centro);
      return `<circle cx="${x}" cy="${y}" r="38" class="zona"/><text x="${x}" y="${y + 52}" class="zona-txt">${esc(z.nombre)}</text>`;
    }).join('');
    const [bx, by] = this.punto(BODEGA.centro);
    const bodega = `<rect x="${bx - 9}" y="${by - 9}" width="18" height="18" rx="3" class="bodega"/><text x="${bx + 14}" y="${by + 4}" class="bodega-txt">Bodega</text>`;
    const puntos = vehiculos.map((v) => {
      const [x, y] = this.punto(v.ubicacion);
      const estado = v.estadoVisible(ahora);
      const r = v.placa === resaltar ? 9 : 5.5;
      return `<circle cx="${x}" cy="${y}" r="${r}" class="veh ${estado}${v.placa === resaltar ? ' resaltado' : ''}" data-placa="${esc(v.placa)}"><title>${esc(v.placa)} · ${esc(v.conductor)}</title></circle>`;
    }).join('');
    return `<svg viewBox="0 0 ${ANCHO} ${ALTO}" class="mapa" role="img" aria-label="Mapa esquemático de la flota">
      <defs><pattern id="cuadricula" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" class="rejilla"/></pattern></defs>
      <rect width="${ANCHO}" height="${ALTO}" fill="url(#cuadricula)"/>
      <path d="M40 300 C 180 260, 300 330, 620 250" class="rio"/><text x="560" y="238" class="rio-txt">Río Pamplonita</text>
      ${zonas}${bodega}${puntos}
    </svg>`;
  }
}
