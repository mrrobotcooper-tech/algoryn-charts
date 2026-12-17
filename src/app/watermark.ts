// The Algoryn logo in each chart's background watermark, above Vela's «SYMBOL · timeframe».
// Vela builds the watermark (div.vela-watermark: the mark, then the replay line) inside every
// chart it creates; this puts the logo first in it. The mark is an inline SVG with the logo
// image embedded, so it also travels with Vela's PNG export of the watermark.
import LOGO from '../brand/logo.svg?raw';

const LOGO_CLASS = 'oc-wm-logo';

function decorate(mark: Element): void {
    if (mark.firstElementChild?.classList.contains(LOGO_CLASS)) return;
    const holder = document.createElement('template');
    holder.innerHTML = LOGO.trim();
    const svg = holder.content.firstElementChild;
    if (!svg) return;
    svg.classList.add(LOGO_CLASS);
    mark.prepend(svg);
}

export function registerWatermarkLogo(): void {
    const marks = document.getElementsByClassName('vela-watermark'); // live: charts come and go
    let queued = false;
    const pass = (): void => {
        queued = false;
        for (const mark of Array.from(marks)) decorate(mark);
    };
    // One pass per frame at most, whatever the number of DOM changes.
    new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(pass);
    }).observe(document.getElementById('app') ?? document.body, { childList: true, subtree: true });
    pass();
}
