import localFont from 'next/font/local';

/**
 * Polices auto-hébergées (aucun appel à Google Fonts : plus rapide et conforme RGPD).
 * Titres en Roboto Condensed (registre « fiche technique »), texte en Montserrat.
 */
export const display = localFont({
  src: '../../node_modules/@fontsource-variable/roboto-condensed/files/roboto-condensed-latin-wght-normal.woff2',
  variable: '--font-display',
  weight: '100 900',
  display: 'swap',
});

export const body = localFont({
  src: '../../node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2',
  variable: '--font-body',
  weight: '100 900',
  display: 'swap',
});
