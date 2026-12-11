import { Instrument_Serif } from 'next/font/google';

export const serifDePortada = Instrument_Serif({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--fuente-portada',
});
