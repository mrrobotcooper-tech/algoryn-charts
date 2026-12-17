# Algoryn Charts

Plataforma personal de gráficos, gratis y local. Corre en tu computadora: sin cuentas, sin
servidores propios y sin claves de API. Usa datos públicos de mercado en tiempo real y series
macro oficiales.

Está construida sobre proyectos de código abierto: **[Vela](https://velacharts.dev)** (motor de
gráficos de LuxAlgo), **[PineTS](https://github.com/LuxAlgo/PineTS)** (ejecución de Pine Script en
JavaScript) y **Monaco** (el editor de VS Code). No es un producto de TradingView ni está afiliada a
TradingView.

El logotipo —la A con velas y el filo cian— está en `public/brand/algoryn-logo.jpg`. La interfaz
usa esa paleta (navy, azul eléctrico y cian) y la tipografía Montserrat.

## Inicio rápido

Hace falta **Node.js** LTS desde <https://nodejs.org> (mínimo 20.19 o 22.12).

En Windows, doble clic en **`INICIAR.bat`**. La primera vez instala las dependencias y después abre
el navegador en **<http://localhost:5173>**. Deja abierta esa ventana mientras uses la aplicación.
Para cerrarla: `Ctrl+C` o cierra la ventana.

En cualquier sistema, desde una terminal:

```bash
npm install
npm run dev
# abre http://localhost:5173
```

> Todo se guarda en el navegador, asociado a la dirección. Entra siempre por
> **http://localhost:5173** (no por `127.0.0.1:5173`, que el navegador trata como otro sitio)
> y usa **Copia de seguridad** (icono de la barra superior) para llevar tu configuración a otro equipo.

## Qué incluye

- **Gráfico**: velas, Heikin Ashi, barras, línea, área, línea base y más; escala lineal, logarítmica
  y porcentual; zoom, desplazamiento por el historial, cruz, autoescala, OHLC, volumen, cuenta
  regresiva de la vela, comparar símbolos, captura de pantalla, pantalla completa y multi-gráfico
  con sincronización.
- **Temporalidades**: 1m, 3m, 5m, 15m, 30m, 1h, 2h, 4h, 6h, 8h, 12h, 1D, 3D, 1S, 1M (la de 3 días
  se arma con velas diarias y coincide con las velas de 3 días de Binance).
- **Datos en vivo sin claves**: Binance (spot y perpetuos), Coinbase y Hyperliquid (incluye los
  mercados HIP-3 de oro, plata, petróleo, índices, EUR/USD y acciones). Indicador de conexión
  (En vivo / Retrasado / Sin conexión) y reconexión automática. Al llegar a la vela más antigua se
  carga más historial solo (hasta 20 000 velas), y el botón de rango «Todo» muestra todo el
  historial disponible.
- **Datos macro oficiales sin claves**: el M2 de 21 economías (`ECONOMICS:USM2`, `ECONOMICS:CNM2`…)
  y tipos de cambio diarios (`FX:EURUSD`, `FX_IDC:CADUSD`…), con operaciones como
  `ECONOMICS:EUM2*FX:EURUSD`. Los scripts de **M2 global** de TradingView corren sin cambios. Los
  datos vienen de bancos centrales, el FMI y la OCDE; los descarga el servidor local y quedan
  guardados. Detalle y aproximaciones en [docs/DATOS-MACRO.md](docs/DATOS-MACRO.md).
- **Herramientas de dibujo** de Vela: líneas, Fibonacci, patrones, mediciones, formas, texto,
  íconos, posiciones largas/cortas; imán, bloqueo, duplicar, deshacer/rehacer, ocultar, borrar todo.
- **Indicadores**: los 108 nativos de Vela con buscador por nombre, siglas (RSI, MACD, VWAP…) y
  categorías, favoritos, parámetros, colores, ocultar/eliminar y varias instancias.
- **Editor Pine** (Monaco, en español) con resaltado, autocompletado, buscar/reemplazar, consola de
  errores con línea, importar/exportar `.pine`, y la biblioteca **Mis indicadores** con ejemplos
  propios. Si un script pide datos que la app no tiene (`TVC:DXY`, `ECONOMICS:USGDP`…), lo avisa al
  ejecutar; los valores enormes se ven compactos en el eje («123,5 B»).
- **Dos modos de ejecución**: *Pine Script* (v5/v6 que PineTS soporta) y *PineTS (JavaScript)*,
  este último aislado y solo con tu permiso.
- **Adaptar con IA**: si un script no corre, copia al portapapeles un prompt completo (versión de
  PineTS, error real y código) para pegarlo en ChatGPT o Claude. La app no llama a ninguna IA.
- **Extras**: lista de seguimiento con precios en vivo, alertas de precio locales, Bar Replay,
  probador de estrategias (métricas del motor PineTS), tema oscuro/claro y copia de seguridad.
- **Marca**: el logotipo de Algoryn en la barra superior, la pantalla de carga, el favicon, el
  diálogo «Acerca de» y la marca de agua de cada gráfico (también en la captura PNG).

Detalle completo: [docs/INFORME-FUNCIONALIDADES.md](docs/INFORME-FUNCIONALIDADES.md) ·
Compatibilidad Pine: [docs/COMPATIBILIDAD-PINE.md](docs/COMPATIBILIDAD-PINE.md) ·
Datos macro: [docs/DATOS-MACRO.md](docs/DATOS-MACRO.md) ·
Licencias: [docs/LICENCIAS.md](docs/LICENCIAS.md)

Si quieres construir una variante desde cero, el prompt de
**[PROMPT-CLAUDE-CODE.md](PROMPT-CLAUDE-CODE.md)** resume las versiones y las fuentes de datos que
funcionan juntas.

## Recorrido

1. Arranca con `npm run dev` (o `INICIAR.bat`). Abre en **BTC/USDT 4h** con datos en vivo.
2. Cambia de temporalidad (4h → 1h → 1D) y de activo desde la **Lista de seguimiento**.
3. **Indicadores** → busca y agrega varios (RSI, MACD, Bollinger, EMA, VWAP…).
4. Dibuja una **línea de tendencia** (grupo *Líneas*) y un **Fibonacci**.
5. **Editor Pine** → *Abrir* → «Algoryn Demo · Tendencia y señales» → *Ejecutar*.
6. Pega un indicador público de TradingView → *Ejecutar*. Si falla, *Adaptar con IA* → pega el
   prompt en ChatGPT o Claude → pega la respuesta → *Ejecutar*.
7. *Guardar* en **Mis indicadores**.
8. Cierra el navegador y vuelve a abrir <http://localhost:5173>: la configuración sigue ahí.

## Pruebas automáticas

```bash
npm run typecheck   # TypeScript estricto
npm run test:e2e    # Playwright con tu Google Chrome instalado (datos reales de mercado)
```

Son 39 pruebas de punta a punta contra datos reales: carga y tiempo real (spot y perpetuos), las 15
temporalidades, indicadores, dibujos, editor y ejecución de Pine v5/v6, inputs, `request.security`,
errores, datos que la app no tiene y valores enormes, M2 global con datos macro oficiales,
biblioteca, persistencia, copia de seguridad, modo JavaScript aislado, «Adaptar con IA», alertas,
estrategias, Bar Replay, lista de seguimiento, multi-gráfico, proveedores, temas e historial
progresivo. SMA, EMA y RSI se comparan con una implementación independiente, y el M2 de EE. UU. con
FRED.

El informe queda en `tests/.report/index.html`. Sin Chrome instalado: `npx playwright install chromium`
y luego `PW_CHANNEL=chromium npm run test:e2e`.

## Aviso

Herramienta personal y educativa. Las señales de los indicadores de ejemplo son ejemplos de
programación, no recomendaciones de inversión. Los precios HIP-3 de Hyperliquid son precios de esos
mercados perpetuos, no cotizaciones oficiales del activo subyacente. Pine Script® es una marca de
TradingView, Inc.; este proyecto no está afiliado a TradingView.
