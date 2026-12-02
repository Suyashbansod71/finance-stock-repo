export const APP_NAME = 'NikkiVest';
export const APP_TAGLINE = "Nikki's guide to growing money";

/** App icon: indigo→fuchsia tile, "N" whose last stroke is a rising arrow, plus a sparkle. */
export const iconSvg = (radius = 14) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4f46e5"/><stop offset="0.55" stop-color="#7c3aed"/><stop offset="1" stop-color="#d946ef"/></linearGradient></defs>
<rect width="64" height="64" rx="${radius}" fill="url(#g)"/>
<path d="M19 47V19l26 28V20" fill="none" stroke="#fff" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
<path transform="translate(5 -2)" d="M50 9l1.8 4.7L56.5 15.5l-4.7 1.8L50 22l-1.8-4.7L43.5 15.5l4.7-1.8z" fill="#fbcfe8"/>
</svg>`;

export const iconDataUri = (radius?: number) => `data:image/svg+xml;utf8,${encodeURIComponent(iconSvg(radius))}`;
