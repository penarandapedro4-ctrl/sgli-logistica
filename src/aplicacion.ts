import { Conductor, type Envio, type Usuario, type Vehiculo } from './dominio';
import {
  AlmacenamientoNavegador, ColaSinConexion, ConexionRed, PLACAS_SIN_SENAL, RepositorioLogistico, SimuladorGPS,
  estadoSimulado, usuariosSimulados, type Almacenamiento,
} from './infraestructura';
import { ServicioAutenticacion, ServicioDespachos, ServicioFlota, ServicioRastreo } from './servicios';
import { Enrutador, type Ruta } from './ui/enrutador';
import { esc } from './ui/utilidades';
import type { Vista } from './ui/vista';
import { VistaConductor } from './ui/vistas/vista-conductor';
import { VistaDespachos } from './ui/vistas/vista-despachos';
import { VistaIngreso } from './ui/vistas/vista-ingreso';
import { VistaMisEnvios } from './ui/vistas/vista-mis-envios';
import { VistaPanel } from './ui/vistas/vista-panel';

export const INTERVALO_MS = 2000;
export const MAX_AVISOS = 2;

/** Raíz de composición: crea los servicios, conecta la persistencia y arranca el enrutador. */
export class Aplicacion {
  readonly auth: ServicioAutenticacion;
  readonly flota: ServicioFlota;
  readonly despachos: ServicioDespachos;
  readonly rastreo: ServicioRastreo;
  readonly red = new ConexionRed();
  private readonly repositorio: RepositorioLogistico;
  private readonly vehiculos: Vehiculo[];
  private readonly envios: Envio[];
  private enrutador!: Enrutador;
  private temporizador: number | undefined;
  private guardadoPendiente = false;

  constructor(private readonly raiz: HTMLElement, almacen: Almacenamiento = new AlmacenamientoNavegador()) {
    this.repositorio = new RepositorioLogistico(almacen);
    const estado = this.repositorio.cargar() ?? estadoSimulado();
    this.vehiculos = estado.vehiculos;
    this.envios = estado.envios;
    const guardar = () => this.programarGuardado();
    this.auth = new ServicioAutenticacion(usuariosSimulados(), almacen);
    this.flota = new ServicioFlota(this.vehiculos);
    this.despachos = new ServicioDespachos(this.envios, this.flota, guardar);
    this.rastreo = new ServicioRastreo(this.flota, this.despachos, new SimuladorGPS(PLACAS_SIN_SENAL), new ColaSinConexion(almacen), this.red, guardar);
    for (const u of usuariosSimulados()) if (u instanceof Conductor) this.rastreo.controlarManualmente(u.placaAsignada);
  }

  get usuario(): Usuario | null { return this.auth.sesionActual(); }

  iniciar(): void {
    this.raiz.innerHTML = `
      <div class="aviso-simulado" role="note">Prototipo académico · Todos los vehículos, conductores, clientes y posiciones GPS son <strong>datos simulados</strong>.</div>
      <header class="barra"><div class="marca">SGLI <span>Transportes y Logística del Norte</span></div><nav id="menu"></nav></header>
      <main id="contenido"></main>
      <div id="avisos" aria-live="polite"></div>`;
    const rutas: Ruta[] = [
      { ruta: 'ingreso', publica: true, crear: () => new VistaIngreso(this) },
      { ruta: 'panel', permiso: 'ver-flota', crear: () => new VistaPanel(this) },
      { ruta: 'despachos', permiso: 'gestionar-despachos', crear: () => new VistaDespachos(this) },
      { ruta: 'conductor', permiso: 'reportar-ubicacion', crear: () => new VistaConductor(this) },
      { ruta: 'mis-envios', permiso: 'ver-mis-envios', crear: () => new VistaMisEnvios(this) },
    ];
    this.enrutador = new Enrutador(rutas, this.raiz.querySelector('#contenido')!, () => this.usuario, (v) => this.alNavegar(v));
    this.enrutador.resolver();
    this.temporizador = window.setInterval(() => this.ciclo(), INTERVALO_MS);
  }

  detener(): void { window.clearInterval(this.temporizador); }

  ciclo(): void {
    this.rastreo.ciclo();
    this.enrutador.vistaActual?.actualizar();
  }

  irA(ruta: string): void { location.hash = ruta; }

  cerrarSesion(): void { this.auth.cerrarSesion(); this.irA('#ingreso'); }

  reiniciarDatos(): void {
    this.repositorio.reiniciar();
    this.auth.cerrarSesion();
    location.hash = '#ingreso';
    location.reload();
  }

  notificar(mensaje: string, tipo: 'ok' | 'error' = 'ok'): void {
    const caja = this.raiz.querySelector('#avisos')!;
    const aviso = document.createElement('div');
    aviso.className = `aviso ${tipo}`;
    aviso.textContent = mensaje;
    caja.appendChild(aviso);
    // R4: como máximo dos avisos a la vez, para no tapar los botones ni el estado de la red
    while (caja.children.length > MAX_AVISOS) caja.firstElementChild!.remove();
    setTimeout(() => aviso.remove(), 4000);
  }

  private alNavegar(vista: Vista): void {
    document.title = `${vista.titulo} · SGLI`;
    this.raiz.querySelector('#avisos')!.innerHTML = ''; // R4: los avisos no pasan de una pantalla a otra
    const u = this.usuario;
    const menu = this.raiz.querySelector('#menu')!;
    if (!u) { menu.innerHTML = ''; return; }
    const enlaces: Array<[string, string, boolean]> = [
      ['#panel', 'Panel de flota', u.puede('ver-flota')],
      ['#despachos', 'Despachos', u.puede('gestionar-despachos')],
      ['#conductor', 'Mi ruta', u.puede('reportar-ubicacion')],
      ['#mis-envios', 'Mis envíos', u.puede('ver-mis-envios')],
    ];
    menu.innerHTML = enlaces.filter(([, , ok]) => ok)
      .map(([h, t]) => `<a href="${h}" class="${location.hash === h ? 'activo' : ''}">${t}</a>`).join('') +
      `<span class="quien">${esc(u.nombre)} · ${esc(u.rol)}</span>
       <button id="reiniciar" class="sec" title="Vuelve a los datos simulados iniciales">Reiniciar datos</button>
       <button id="salir" class="sec">Salir</button>`;
    menu.querySelector('#salir')!.addEventListener('click', () => this.cerrarSesion());
    menu.querySelector('#reiniciar')!.addEventListener('click', () => this.reiniciarDatos());
  }

  /** Guarda como máximo una vez por ciclo de eventos, aunque haya muchos cambios seguidos. */
  private programarGuardado(): void {
    if (this.guardadoPendiente) return;
    this.guardadoPendiente = true;
    queueMicrotask(() => { this.guardadoPendiente = false; this.repositorio.guardar(this.vehiculos, this.envios); });
  }
}
