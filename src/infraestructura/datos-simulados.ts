/*
 * DATOS SIMULADOS (uso académico). Ninguno corresponde a personas, vehículos ni clientes reales.
 * Se generan con una semilla fija para que el prototipo y las pruebas vean siempre la misma flota.
 */
import {
  Administrador, BODEGA, Cliente, Conductor, Envio, Ubicacion, Usuario, Vehiculo, ZONAS,
  type TipoVehiculo,
} from '../dominio';
import { Aleatorio } from './simulador-gps';

export const TOTAL_VEHICULOS = 50;
/** Vehículos en ruta cuyo GPS no reporta (para probar las alertas de conectividad). */
export const PLACAS_SIN_SENAL = new Set(['TLN113', 'TLN127']);
export const PLACA_CONDUCTOR_DEMO = 'TLN101';

// Resúmenes SHA-256 de las claves de prueba: Admin2026*, Driver2026* y Cliente2026*
const CLAVE_ADMIN = '8d90ed647b948fa80c3c9bbf5316c78f151723f52fb9d6101f818af8afff69ec';
const CLAVE_CONDUCTOR = '20718b06c7729ca2920c549c4b3d8def0de673b1e62fab3366e03c9069a23b42';
const CLAVE_CLIENTE = 'd01f6b3eb44cf08923dc0bc2cc5d95afe7f5d25550659f7f37584e315d5af97b';

const NOMBRES = ['Jorge', 'Luis', 'Andrés', 'Camilo', 'Diego', 'Fabián', 'Óscar', 'Wilson', 'Hernán', 'Iván'];
const APELLIDOS = ['Ramírez', 'Contreras', 'Ortega', 'Villamizar', 'Jaimes', 'Peña', 'Carrillo', 'Rincón', 'Suárez', 'Durán'];

export function usuariosSimulados(): Usuario[] {
  return [
    new Administrador('u-admin', 'Administrador de flota', 'admin@logistica.com', CLAVE_ADMIN),
    new Conductor('u-cond1', 'Jorge Ramírez', 'conductor1@logistica.com', CLAVE_CONDUCTOR, PLACA_CONDUCTOR_DEMO),
    new Cliente('u-cli1', 'Marcela Rojas', 'cliente@logistica.com', CLAVE_CLIENTE, 'Distribuidora El Progreso'),
  ];
}

export interface EstadoInicial { vehiculos: Vehiculo[]; envios: Envio[] }

export function estadoSimulado(ahora = new Date()): EstadoInicial {
  const azar = new Aleatorio(2026);
  const cerca = (u: Ubicacion, km: number) =>
    new Ubicacion(u.lat + (azar.siguiente() - 0.5) * km / 55, u.lng + (azar.siguiente() - 0.5) * km / 55);
  const hace = (min: number) => new Date(ahora.getTime() - min * 60_000);

  const vehiculos: Vehiculo[] = [];
  for (let i = 1; i <= TOTAL_VEHICULOS; i++) {
    const tipo: TipoVehiculo = i % 5 === 0 ? 'Camión' : i % 2 === 0 ? 'Furgón' : 'Camioneta';
    const capacidad = { Camioneta: 800, Furgón: 1500, Camión: 4000 }[tipo];
    const conductor = i === 1 ? 'Jorge Ramírez' : `${NOMBRES[i % 10]} ${APELLIDOS[(i * 3) % 10]}`;
    const estado = i >= 45 ? 'mantenimiento' : 'disponible';
    const placa = `TLN${100 + i}`;
    const reporte = PLACAS_SIN_SENAL.has(placa) ? hace(15) : hace(0.6 + azar.siguiente() * 0.6);
    vehiculos.push(new Vehiculo(placa, tipo, capacidad, conductor, cerca(BODEGA.centro, 1.2), estado, reporte));
  }

  // 14 envíos en ruta, 5 pendientes por asignar y 6 entregados durante el día
  const envios: Envio[] = [];
  let guia = 10001;
  const nuevo = (destinoIdx: number, peso: number, cliente = 'u-cli1') => {
    const e = new Envio(`SG-${guia++}`, cliente, `Destinatario ${guia - 10001}`, ZONAS[destinoIdx % ZONAS.length], peso, hace(240));
    envios.push(e);
    return e;
  };
  const enRuta = [1, 3, 6, 8, 9, 11, 13, 16, 18, 21, 24, 27, 30, 33];
  enRuta.forEach((n, k) => {
    const v = vehiculos[n - 1];
    const e = nuevo(k, Math.round(100 + azar.siguiente() * 600), k % 3 === 0 ? 'u-cli1' : `u-cli${2 + (k % 4)}`);
    e.asignar(v.placa, hace(120));
    v.asignarEnvio(e.guia, e.pesoKg);
    if (k % 2 === 1) e.iniciarTransito(hace(90)); // TLN101 (k = 0) queda asignado para que el conductor inicie el recorrido
    // Posición entre la bodega y el destino, según el avance de la ruta
    const avance = BODEGA.centro.avanzarHacia(e.destino.centro, BODEGA.centro.distanciaKm(e.destino.centro) * (0.2 + azar.siguiente() * 0.6));
    const reporte = PLACAS_SIN_SENAL.has(v.placa) ? hace(9) : hace(azar.siguiente() * 0.5);
    v.registrarUbicacion(avance, reporte);
  });
  for (let k = 0; k < 5; k++) nuevo(k + 2, Math.round(200 + azar.siguiente() * 900), k < 2 ? 'u-cli1' : 'u-cli3');
  for (let k = 0; k < 6; k++) {
    const e = nuevo(k + 4, Math.round(80 + azar.siguiente() * 400), k % 2 ? 'u-cli1' : 'u-cli4');
    const v = vehiculos[35 + k];
    e.asignar(v.placa, hace(300)); e.iniciarTransito(hace(280)); e.entregar(hace(200 - k * 20));
  }
  return { vehiculos, envios };
}

/** Empresas cliente simuladas (nombres ficticios). Solo u-cli1 tiene usuario para ingresar. */
export const CLIENTES_SIMULADOS: ReadonlyArray<{ id: string; nombre: string }> = [
  { id: 'u-cli1', nombre: 'Distribuidora El Progreso' },
  { id: 'u-cli2', nombre: 'Ferretería La Diez' },
  { id: 'u-cli3', nombre: 'Droguería San Mateo' },
  { id: 'u-cli4', nombre: 'Agroinsumos del Zulia' },
  { id: 'u-cli5', nombre: 'Textiles Frontera' },
];
