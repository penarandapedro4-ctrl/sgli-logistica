import { describe, expect, it } from 'vitest';
import { AccesoDenegado, Administrador, Cliente, Conductor, Envio, ReglaIncumplida, Ubicacion, Vehiculo, ZONAS, zonaDe, zonaPorId, BODEGA } from '../src/dominio';

const u = new Ubicacion(7.9, -72.5);

describe('Ubicacion', () => {
  it('rechaza coordenadas fuera de rango', () => {
    expect(() => new Ubicacion(91, 0)).toThrow();
    expect(() => new Ubicacion(0, -181)).toThrow();
  });
  it('calcula distancias y avanza hacia un destino sin pasarse', () => {
    const d = BODEGA.centro.distanciaKm(zonaPorId('patios').centro);
    expect(d).toBeGreaterThan(8);
    const paso = BODEGA.centro.avanzarHacia(zonaPorId('patios').centro, 1);
    expect(BODEGA.centro.distanciaKm(paso)).toBeCloseTo(1, 1);
    expect(BODEGA.centro.avanzarHacia(zonaPorId('patios').centro, 100).equals(zonaPorId('patios').centro)).toBe(true);
  });
  it('asigna la zona más cercana', () => {
    expect(zonaDe(zonaPorId('atalaya').centro).id).toBe('atalaya');
    expect(ZONAS).toHaveLength(7);
    expect(() => zonaPorId('no-existe')).toThrow();
  });
});

describe('Usuarios y permisos', () => {
  const admin = new Administrador('a', 'A', 'a@x.com', 'h');
  const cond = new Conductor('c', 'C', 'c@x.com', 'h', 'TLN101');
  const cli = new Cliente('k', 'K', 'k@x.com', 'h', 'Empresa');
  it('cada rol tiene sus permisos y su pantalla de inicio', () => {
    expect(admin.puede('gestionar-despachos')).toBe(true);
    expect(cond.puede('ver-flota')).toBe(false);
    expect(cli.puede('ver-mis-envios')).toBe(true);
    expect([admin.inicio, cond.inicio, cli.inicio]).toEqual(['#panel', '#conductor', '#mis-envios']);
    expect([admin.rol, cond.rol, cli.rol]).toEqual(['administrador', 'conductor', 'cliente']);
  });
  it('exigir lanza AccesoDenegado sin el permiso', () => {
    expect(() => cli.exigir('gestionar-despachos')).toThrow(AccesoDenegado);
    expect(() => admin.exigir('ver-flota')).not.toThrow();
  });
});

describe('Vehiculo', () => {
  const nuevo = () => new Vehiculo('ABC123', 'Furgón', 1500, 'X', u, 'disponible', new Date('2026-12-01T10:00:00'));
  it('valida placa y capacidad', () => {
    expect(() => new Vehiculo('abc12', 'Furgón', 100, 'X', u)).toThrow(ReglaIncumplida);
    expect(() => new Vehiculo('ABC123', 'Furgón', 0, 'X', u)).toThrow(ReglaIncumplida);
  });
  it('pasa a sin señal después de 2 minutos sin reportes', () => {
    const v = nuevo();
    expect(v.estadoVisible(new Date('2026-12-01T10:01:00'))).toBe('disponible');
    expect(v.estadoVisible(new Date('2026-12-01T10:03:00'))).toBe('sin-senal');
  });
  it('ignora reportes más antiguos que el último', () => {
    const v = nuevo();
    expect(v.registrarUbicacion(new Ubicacion(7.8, -72.4), new Date('2026-12-01T09:00:00'))).toBe(false);
    expect(v.registrarUbicacion(new Ubicacion(7.8, -72.4), new Date('2026-12-01T10:05:00'))).toBe(true);
    expect(v.ubicacion.lat).toBe(7.8);
  });
  it('asigna envíos solo si está disponible y tiene capacidad', () => {
    const v = nuevo();
    expect(() => v.asignarEnvio('SG-10001', 2000)).toThrow(ReglaIncumplida);
    v.asignarEnvio('SG-10001', 500);
    expect(v.estado).toBe('en-ruta');
    expect(() => v.asignarEnvio('SG-10002', 10)).toThrow(ReglaIncumplida);
    expect(() => v.enviarAMantenimiento()).toThrow(ReglaIncumplida);
    v.liberar();
    expect(v.envioActual).toBeNull();
    v.enviarAMantenimiento();
    expect(v.estadoVisible(new Date('2027-01-01'))).toBe('mantenimiento');
  });
});

describe('Envio', () => {
  const nuevo = () => new Envio('SG-10001', 'u-cli1', 'Tienda', zonaPorId('centro'), 300);
  it('valida guía, destinatario y peso', () => {
    expect(() => new Envio('X-1', 'c', 'd', zonaPorId('centro'), 1)).toThrow(ReglaIncumplida);
    expect(() => new Envio('SG-10001', 'c', ' ', zonaPorId('centro'), 1)).toThrow(ReglaIncumplida);
    expect(() => new Envio('SG-10001', 'c', 'd', zonaPorId('centro'), 0)).toThrow(ReglaIncumplida);
  });
  it('sigue el ciclo registrado → asignado → en tránsito → entregado', () => {
    const e = nuevo();
    e.asignar('TLN101'); e.iniciarTransito(); e.entregar();
    expect(e.estado).toBe('entregado');
    expect(e.historial.map((h) => h.estado)).toEqual(['registrado', 'asignado', 'en-transito', 'entregado']);
    expect(e.activo).toBe(false);
  });
  it('no permite saltarse estados ni cancelar en tránsito', () => {
    const e = nuevo();
    expect(() => e.entregar()).toThrow(ReglaIncumplida);
    e.asignar('TLN101'); e.iniciarTransito();
    expect(() => e.cancelar('x')).toThrow(ReglaIncumplida);
  });
});
