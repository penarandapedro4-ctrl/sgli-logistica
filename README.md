# SGLI · Sistema de Gestión Logística Integral

Prototipo funcional del proyecto de formulación de software para **Transportes y Logística del Norte S.A.S.** (Cúcuta), desarrollado en **TypeScript** con programación orientada a objetos.

> **Todos los datos son simulados.** Los 50 vehículos (TLN101 a TLN150), conductores, empresas cliente, envíos y posiciones GPS se generan con una semilla fija en `src/infraestructura/datos-simulados.ts`. No corresponden a personas, vehículos ni empresas reales.

**Versión publicada:** https://penarandapedro4-ctrl.github.io/sgli-logistica/

Autor: Pedro Alonso Peñaranda Duran · Corporación Universitaria Iberoamericana · Ingeniería de Software

## Qué se puede hacer

| Rol | Cuenta de prueba | Funciones |
|-----|------------------|-----------|
| Administrador | admin@logistica.com / Admin2026* | Indicadores, filtros, mapa con rastreo GPS simulado, alertas de vehículos sin señal, registro y asignación de envíos |
| Conductor (TLN101) | conductor1@logistica.com / Driver2026* | Iniciar recorrido, reportar ubicación, modo sin conexión con sincronización, confirmar entrega |
| Cliente | cliente@logistica.com / Cliente2026* | Consultar envíos por número de guía y ver su línea de tiempo |

El botón **Reiniciar datos** devuelve el prototipo a los datos simulados iniciales.

## Instalación local

Requisitos: [Node.js](https://nodejs.org) 20 o superior y Git.

```bash
git clone https://github.com/penarandapedro4-ctrl/sgli-logistica.git
cd sgli-logistica
npm install
npm run dev        # abre http://localhost:5173
```

| Comando | Para qué sirve |
|---------|----------------|
| `npm run dev` | Servidor de desarrollo |
| `npm test` | Pruebas unitarias |
| `npm run cobertura` | Pruebas con informe de cobertura (mínimo 80 %) |
| `npm run build` | Revisión de tipos y compilación a `dist/` |
| `npm run preview` | Sirve la versión compilada |

## Arquitectura

```
src/
├── dominio/          Entidades y reglas del negocio (sin dependencias)
│   ├── usuario.ts        Usuario (abstracta) → Administrador, Conductor, Cliente
│   ├── vehiculo.ts       Vehiculo: estados, capacidad, señal GPS
│   ├── envio.ts          Envio: ciclo de vida con transiciones validadas
│   ├── ubicacion.ts      Coordenadas y distancia (Haversine)
│   ├── zona.ts           Zonas de Cúcuta y bodega
│   └── errores.ts        ErrorNegocio → ReglaIncumplida, AccesoDenegado, NoEncontrado
├── servicios/        Casos de uso
│   ├── autenticacion.ts  Inicio de sesión con SHA-256 y bloqueo por intentos
│   ├── flota.ts          Filtros e indicadores
│   ├── despachos.ts      Registro, sugerencia y asignación de envíos
│   └── rastreo.ts        Ciclo GPS, reportes del conductor y sincronización
├── infraestructura/  Detalles técnicos intercambiables
│   ├── simulador-gps.ts  ProveedorGPS (interfaz) → SimuladorGPS
│   ├── cola-sin-conexion.ts  Caché local de reportes
│   ├── almacenamiento.ts Almacenamiento (interfaz) → Navegador / Memoria
│   ├── repositorio.ts    Persistencia de flota y envíos
│   └── datos-simulados.ts
├── ui/               Vista (abstracta) → VistaIngreso, VistaPanel, VistaDespachos, VistaConductor, VistaMisEnvios
└── aplicacion.ts     Raíz de composición
tests/                Pruebas unitarias (Vitest)
docs/                 Historias de usuario, evaluación, capturas y recorrido automatizado
```

## Integración y despliegue continuo

`.github/workflows/despliegue.yml` ejecuta en cada `push` a `main`: instalación, pruebas con cobertura, compilación y publicación en GitHub Pages. Si una prueba falla, no se publica.

## Documentación

- [Documento final del proyecto (PDF)](documentos/) · formulación corregida, prototipo, implementación orientada a objetos y manual técnico
- [Historias de usuario y criterios de aceptación](docs/historias-de-usuario.md)
- [Evaluación del prototipo y refinamientos](docs/evaluacion-prototipo.md)

## Alcance del prototipo

Es un prototipo evolutivo de la interfaz y de las reglas del negocio. Lo que en la formulación corresponde a microservicios, base de datos, Docker y GPS real se reemplaza aquí por servicios en el navegador, `localStorage` y un simulador con interfaces (`ProveedorGPS`, `Almacenamiento`) que permiten cambiarlos por las implementaciones reales sin tocar el dominio.
