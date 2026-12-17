// Visual identity: Algoryn dark/light themes (Vela's theme registry), the brand button and
// the theme toggle in the topbar, and the "Acerca de" dialog with versions and attributions.
import { createTheme, registerTheme } from '@luxalgo/vela';
import { registerWidgetAction, type WidgetContext } from '@luxalgo/vela/plugin';
import { Dialog } from '@luxalgo/vela/ui';
import { workspace, VERSIONS } from './app';
import { load, save } from './storage';

export type ThemeMode = 'dark' | 'light';
export const THEME_IDS: Record<ThemeMode, string> = { dark: 'algoryn-dark', light: 'algoryn-light' };

/** Algoryn palette, sampled from the product logo: navy ground, electric blue and cyan. */
export const BRAND = {
    ink: '#04101C',
    ink2: '#0C1628',
    deep: '#102033',
    blue: '#149BFF',
    cyan: '#14D6E4',
    glow: '#07F0E8',
    mint: '#1ED4A4',
} as const;

/** Montserrat styles the app chrome only: the chart canvas keeps the narrower system sans
 *  so prices still fit the fixed-width price axis. */
export const BRAND_FONT = "'Montserrat Variable', Montserrat, 'Segoe UI', system-ui, sans-serif";

export function registerThemes(): void {
    registerTheme({
        id: THEME_IDS.dark,
        label: 'Algoryn oscuro',
        theme: createTheme({
            base: 'dark',
            accent: BRAND.cyan,
            radius: 'md',
            colors: { background: BRAND.ink, grid: '#0C1C30', border: '#17344C', up: BRAND.mint, down: '#FF5C73', accent: BRAND.cyan },
            tokens: { font: BRAND_FONT, 'accent-bright': BRAND.glow, 'fg-on-fill': '#04101C', 'surface-elev': BRAND.ink2, 'surface-overlay': BRAND.ink2 },
        }),
    });
    registerTheme({
        id: THEME_IDS.light,
        label: 'Algoryn claro',
        theme: createTheme({
            base: 'light',
            accent: BRAND.blue,
            radius: 'md',
            colors: { background: '#FFFFFF', grid: '#E7F2F6', border: '#C9DDE6', up: '#0F9D72', down: '#E5484D', accent: BRAND.blue },
            tokens: { font: BRAND_FONT, 'accent-bright': '#0C7EC4', 'fg-on-fill': '#FFFFFF' },
        }),
    });
}

export const themeMode = (): ThemeMode => load<ThemeMode>('theme', 'dark');

export function applyThemeMode(mode: ThemeMode): void {
    save('theme', mode);
    document.documentElement.dataset.ocTheme = mode;
    workspace()?.setTheme(THEME_IDS[mode]);
}

function aboutDialog(ctx: WidgetContext): void {
    const body = document.createElement('div');
    body.className = 'oc-about';
    body.innerHTML = `
      <div class="oc-about-head"><span class="oc-about-logo"></span><div><b>Algoryn Charts</b><small>v${VERSIONS.app} · uso personal, no comercial</small></div></div>
      <p>Plataforma personal de análisis técnico. Datos de mercado públicos de Binance, Coinbase y Hyperliquid (sin claves de API).</p>
      <table class="oc-kv">
        <tr><td>Motor de gráficos</td><td>Vela™ ${VERSIONS.vela} (LuxAlgo, Apache-2.0)</td></tr>
        <tr><td>Motor de scripts</td><td>PineTS ${VERSIONS.pinets} (LuxAlgo, AGPL-3.0)</td></tr>
        <tr><td>Puente Vela–PineTS</td><td>vela-pinets ${VERSIONS.velaPinets} (LuxAlgo, AGPL-3.0)</td></tr>
        <tr><td>Editor de código</td><td>Monaco Editor ${VERSIONS.monaco} (Microsoft, MIT)</td></tr>
      </table>
      <p class="oc-muted">Gráficos con tecnología <a href="https://velacharts.dev" target="_blank" rel="noopener noreferrer">Vela™</a>.
      Pine Script® es una marca de TradingView, Inc.; esta aplicación no está afiliada a TradingView ni a LuxAlgo.
      Las señales de los indicadores de ejemplo son ejemplos técnicos, no recomendaciones de inversión.</p>`;
    const dlg = new Dialog({ title: 'Acerca de Algoryn Charts', content: body, host: ctx.host, closeOnBackdrop: true, onOpenChange: (o) => !o && setTimeout(() => dlg.destroy(), 300) });
    dlg.show();
}

export function registerThemeActions(): void {
    registerWidgetAction({
        id: 'oc.brand',
        target: 'topbar',
        align: 'left',
        order: -1000,
        icon: 'oc-logo',
        label: 'Algoryn Charts',
        run: (ctx) => aboutDialog(ctx),
    });
    registerWidgetAction({
        id: 'oc.theme',
        target: 'topbar',
        icon: 'oc-sun',
        iconOnly: true,
        label: 'Cambiar tema claro/oscuro',
        run: () => applyThemeMode(themeMode() === 'dark' ? 'light' : 'dark'),
    });
}
