import { beforeEach, describe, expect, it } from 'vitest';
import { AccesoDenegado, Conductor, NoEncontrado, ReglaIncumplida, Ubicacion, type Usuario } from '../src/dominio';
import {
  AlmacenamientoMemoria, ColaSinConexion, ConexionRed, PLACAS_SIN_SENAL, RepositorioLogistico, SimuladorGPS,
  estadoSimulado, usuariosSimulados, MAX_REPORTES_EN_COLA,
} from '../src/infraestructura';
import { MAX_INTENTOS, ServicioAutenticacion, ServicioDespachos, ServicioFlota, ServicioRastreo } from '../src/servicios';

const AHORA = new Date('2026-12-10T15:00:00');

function montar() {
  const almacen = new AlmacenamientoMemoria();
  const { vehiculos, envios } = estadoSimulado(AHORA);
  const usuarios = usuariosSimulados();
  const flota = new ServicioFlota(vehiculos);
  const despachos = new ServicioDespachos(envios, flota);
  const red = new ConexionRed();
  const rastreo = new ServicioRastreo(flota, despachos, new SimuladorGPS(PLACAS_SIN_SENAL), new ColaSinConexion(almacen), red);
  const [admin, conductor, cliente] = usuarios as [Usuario, Conductor, Usuario];
  return { almacen, vehiculos, envios, usuarios, flota, despachos, red, rastreo, admin, conductor, cliente };
}

describe('Datos simulados', () => {
  it('generan siempre la misma flota de 50 vehículos', () => {
    const a = estadoSimulado(AHORA), b = estadoSimulado(AHORA);
    expect(a.vehiculos).toHaveLength(50);
    expect(a.vehiculos.map((v) => v.ubicacion.lat)).toEqual(b.vehiculos.map((v) => v.ubicacion.lat));
  });
  it('tienen la distribución esperada de estados', () => {
    const i = new ServicioFlota(estadoSimulado(AHORA).vehiculos).indicadores(AHORA);
    expect(i).toMatchObject({ total: 50, enRuta: 12, sinSenal: 2, mantenimiento: 6, disponibles: 30 });
    expect(i.ocupacion).toBe(32);
  });
});

describe('HU1 · Autenticación', () => {
  it('ingresa con las credenciales correctas y guarda la sesión', async () => {
    const { usuarios, almacen } = montar();
    const auth = new ServicioAutenticacion(usuarios, almacen);
    const u = await auth.iniciarSesion(' ADMIN@logistica.com ', 'Admin2026*');
    expect(u.rol).toBe('administrador');
    expect(auth.sesionActual()?.id).toBe(u.id);
    auth.cerrarSesion();
    expect(auth.sesionActual()).toBeNull();
  });
  it('rechaza contraseña errónea y bloquea tras 5 intentos', async () => {
    const { usuarios, almacen } = montar();
    const auth = new ServicioAutenticacion(usuarios, almacen);
    for (let i = 0; i < MAX_INTENTOS; i++) await expect(auth.iniciarSesion('admin@logistica.com', 'mal')).rejects.toThrow('incorrectos');
    await expect(auth.iniciarSesion('admin@logistica.com', 'Admin2026*')).rejects.toThrow('bloqueada');
  });
});

describe('HU3 · Filtros de flota', () => {
  it('filtra por estado, zona y texto', () => {
    const { flota } = montar();
    expect(flota.filtrar({ estado: 'mantenimiento' }, AHORA)).toHaveLength(6);
    expect(flota.filtrar({ texto: 'tln101' }, AHORA).map((v) => v.placa)).toEqual(['TLN101']);
    expect(flota.filtrar({ texto: 'ramírez', estado: 'todos', zona: 'todas' }, AHORA).length).toBeGreaterThan(0);
    const enZona = flota.filtrar({ zona: 'industrial' }, AHORA);
    expect(enZona.length).toBeLessThan(50);
  });
  it('indicadores sin vehículos operativos dan ocupación 0', () => {
    expect(new ServicioFlota([]).indicadores(AHORA).ocupacion).toBe(0);
  });
});

describe('HU5 · Despachos', () => {
  let m: ReturnType<typeof montar>;
  beforeEach(() => { m = montar(); });

  it('registra con guía consecutiva y solo para el administrador', () => {
    const e = m.despachos.registrar(m.admin, 'u-cli2', 'Bodega Sur', 'patios', 900);
    expect(e.guia).toBe('SG-10026');
    expect(() => m.despachos.registrar(m.cliente, 'u-cli1', 'X', 'centro', 1)).toThrow(AccesoDenegado);
  });
  it('sugiere el vehículo disponible más cercano a la bodega con capacidad suficiente', () => {
    const e = m.despachos.registrar(m.admin, 'u-cli2', 'Bodega Sur', 'patios', 3000);
    const v = m.despachos.sugerirVehiculo(e.guia, AHORA)!;
    expect(v.tipo).toBe('Camión');
    expect(v.estado).toBe('disponible');
  });
  it('no sugiere nada cuando ningún vehículo puede cargar el peso', () => {
    const e = m.despachos.registrar(m.admin, 'u-cli2', 'X', 'patios', 3999);
    m.vehiculos.filter((v) => v.tipo === 'Camión' && v.estado === 'disponible').forEach((v) => v.enviarAMantenimiento());
    expect(m.despachos.sugerirVehiculo(e.guia, AHORA)).toBeNull();
  });
  it('asigna y cancela liberando el vehículo', () => {
    const e = m.despachos.registrar(m.admin, 'u-cli2', 'X', 'villa', 100);
    const v = m.despachos.sugerirVehiculo(e.guia, AHORA)!;
    m.despachos.asignar(m.admin, e.guia, v.placa);
    expect(v.estado).toBe('en-ruta');
    expect(() => m.despachos.asignar(m.admin, e.guia, v.placa)).toThrow(ReglaIncumplida);
    expect(() => m.despachos.cancelar(m.admin, e.guia, '  ')).toThrow(ReglaIncumplida);
    m.despachos.cancelar(m.admin, e.guia, 'Cliente desistió');
    expect(v.estado).toBe('disponible');
    expect(e.estado).toBe('cancelado');
  });
  it('informa guías y placas inexistentes', () => {
    expect(() => m.despachos.consultar('SG-99999')).toThrow(NoEncontrado);
    const e = m.despachos.registrar(m.admin, 'u-cli2', 'X', 'villa', 100);
    expect(() => m.despachos.asignar(m.admin, e.guia, 'ZZZ999')).toThrow(NoEncontrado);
  });
});

describe('HU6 · Conductor y modo sin conexión', () => {
  it('inicia el recorrido y confirma la entrega de su envío', () => {
    const m = montar();
    expect(m.despachos.delVehiculo('TLN101')?.estado).toBe('asignado');
    m.despachos.iniciarRecorrido(m.conductor);
    const e = m.despachos.confirmarEntrega(m.conductor);
    expect(e.estado).toBe('entregado');
    expect(m.flota.buscar('TLN101')!.estado).toBe('disponible');
    expect(() => m.despachos.iniciarRecorrido(m.conductor)).toThrow(ReglaIncumplida);
    expect(() => m.despachos.confirmarEntrega(m.conductor)).toThrow(ReglaIncumplida);
  });
  it('sin red guarda los reportes y los sincroniza en orden al volver la señal', () => {
    const m = montar();
    const v = m.flota.buscar('TLN101')!;
    m.red.cambiar(false);
    const t1 = new Date(Date.now() + 1000), t2 = new Date(Date.now() + 2000);
    expect(m.rastreo.reportar('TLN101', new Ubicacion(7.88, -72.49), t2)).toEqual({ enviado: false, pendientes: 1 });
    m.rastreo.reportar('TLN101', new Ubicacion(7.87, -72.48), t1);
    expect(m.rastreo.sincronizar()).toBe(0);
    m.red.cambiar(true); // la reconexión dispara la sincronización
    expect(m.rastreo.pendientes).toBe(0);
    expect(v.ubicacion.lat).toBe(7.88);
    expect(m.rastreo.reportar('TLN101', new Ubicacion(7.86, -72.47)).enviado).toBe(true);
  });
  it('la cola conserva como máximo 500 reportes', () => {
    const cola = new ColaSinConexion(new AlmacenamientoMemoria());
    for (let i = 0; i < MAX_REPORTES_EN_COLA + 20; i++) cola.encolar({ placa: 'TLN101', lat: 7.9, lng: -72.5, fecha: new Date(i * 1000).toISOString() });
    expect(cola.pendientes).toBe(MAX_REPORTES_EN_COLA);
  });
});

describe('HU4 · Rastreo GPS simulado', () => {
  it('mueve los vehículos en tránsito y no actualiza los que no tienen señal', () => {
    const m = montar();
    const enTransito = m.envios.find((e) => e.estado === 'en-transito' && !PLACAS_SIN_SENAL.has(e.placa!))!;
    const v = m.flota.buscar(enTransito.placa!)!;
    const antes = v.ubicacion.distanciaKm(enTransito.destino.centro);
    const perdido = m.flota.buscar('TLN113')!;
    const reportePerdido = perdido.ultimoReporte;
    m.rastreo.ciclo(new Date());
    expect(v.ubicacion.distanciaKm(enTransito.destino.centro)).toBeLessThan(antes);
    expect(perdido.ultimoReporte).toEqual(reportePerdido);
    expect(perdido.estadoVisible(new Date())).toBe('sin-senal');
  });
  it('R3 · el vehículo del conductor no se mueve solo, pero mantiene la señal mientras haya red', () => {
    const m = montar();
    m.rastreo.controlarManualmente('TLN101');
    const v = m.flota.buscar('TLN101')!;
    const posicion = v.ubicacion;
    const despues = new Date(Date.now() + 5 * 60_000);
    m.rastreo.ciclo(despues);
    expect(v.ubicacion).toBe(posicion);
    expect(v.estadoVisible(despues)).toBe('en-ruta');
    m.red.cambiar(false);
    const masTarde = new Date(despues.getTime() + 5 * 60_000);
    m.rastreo.ciclo(masTarde);
    expect(v.estadoVisible(masTarde)).toBe('sin-senal');
  });
});

describe('HU7 · Portal del cliente', () => {
  it('lista los envíos de su empresa y solo consulta guías propias', () => {
    const m = montar();
    const propios = m.despachos.deCliente('u-cli1');
    expect(propios.length).toBeGreaterThan(0);
    expect(m.despachos.consultarComoCliente(m.cliente, propios[0].guia.toLowerCase()).guia).toBe(propios[0].guia);
    const ajeno = m.envios.find((e) => e.clienteId !== 'u-cli1')!;
    expect(() => m.despachos.consultarComoCliente(m.cliente, ajeno.guia)).toThrow(AccesoDenegado);
    expect(() => m.despachos.consultarComoCliente(m.admin, ajeno.guia)).toThrow(AccesoDenegado);
  });
});

describe('Persistencia', () => {
  it('recupera flota y envíos con su historial', () => {
    const m = montar();
    const e = m.despachos.registrar(m.admin, 'u-cli2', 'X', 'villa', 100);
    m.despachos.cancelar(m.admin, e.guia, 'Prueba');
    const repo = new RepositorioLogistico(m.almacen);
    expect(repo.cargar()).toBeNull();
    repo.guardar(m.vehiculos, m.envios);
    const r = repo.cargar()!;
    expect(r.vehiculos).toHaveLength(50);
    expect(r.envios.map((x) => x.estado)).toEqual(m.envios.map((x) => x.estado));
    expect(r.envios.find((x) => x.guia === e.guia)!.historial.at(-1)!.detalle).toBe('Cancelado: Prueba');
    expect(r.vehiculos.filter((v) => v.estado === 'en-ruta')).toHaveLength(m.vehiculos.filter((v) => v.estado === 'en-ruta').length);
    repo.reiniciar();
    expect(repo.cargar()).toBeNull();
  });
});

describe('Refinamientos tras la evaluación', () => {
  it('R1 · los vehículos estacionados se ubican en la bodega y no en la Zona Industrial', () => {
    const m = montar();
    const enBodega = m.flota.filtrar({ zona: 'bodega' }, AHORA);
    expect(enBodega.length).toBeGreaterThanOrEqual(30);
    expect(m.flota.filtrar({ zona: 'industrial' }, AHORA).length).toBeLessThan(10);
  });
  it('R2 · la guía acepta minúsculas y avisa cuando el formato no es válido', () => {
    const m = montar();
    expect(m.despachos.consultar(' sg-10001 ').guia).toBe('SG-10001');
    expect(() => m.despachos.consultar('10001')).toThrow('Formato de guía inválido');
    expect(() => m.despachos.consultar('SG-77777')).toThrow(NoEncontrado);
  });
});

describe('Criterio de rendimiento (lógica del prototipo)', () => {
  it('procesa 500 reportes de ubicación simultáneos en menos de 200 ms', () => {
    const m = montar();
    const inicio = performance.now();
    for (let i = 0; i < 500; i++) m.rastreo.reportar(m.vehiculos[i % 50].placa, new Ubicacion(7.9, -72.5));
    expect(performance.now() - inicio).toBeLessThan(200);
  });
});
