import {
  Bricolage_Grotesque,
  Cormorant_Garamond,
  Fredoka,
  Inter,
  Montserrat,
  Nunito,
  Playfair_Display,
  Source_Sans_3,
} from 'next/font/google';

const playfairDisplay = Playfair_Display({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  display: 'swap',
  preload: false,
  variable: '--fuente-playfair-display',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--fuente-montserrat',
});

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--fuente-bricolage-grotesque',
});

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--fuente-inter',
});

const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  display: 'swap',
  preload: false,
  variable: '--fuente-cormorant-garamond',
});

const sourceSans3 = Source_Sans_3({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--fuente-source-sans-3',
});

const fredoka = Fredoka({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--fuente-fredoka',
});

const nunito = Nunito({
  subsets: ['latin'],
  display: 'swap',
  preload: false,
  variable: '--fuente-nunito',
});

export const variablesDeFuentes = [
  playfairDisplay,
  montserrat,
  bricolageGrotesque,
  inter,
  cormorantGaramond,
  sourceSans3,
  fredoka,
  nunito,
]
  .map((fuente) => fuente.variable)
  .join(' ');
