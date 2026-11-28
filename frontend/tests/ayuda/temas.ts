import type { Paleta, ResultadoDelTema } from '@/lib/api';
import respuestaDePaletas from '../fixtures/paletas.json';
import vistaPreviaAmarilla from '../fixtures/vista-previa-amarillo.json';

export const paletas = respuestaDePaletas.paletas as Paleta[];
export const vistaPreviaConAjuste = vistaPreviaAmarilla as ResultadoDelTema;

export function paleta(id: Paleta['id']): Paleta {
  const encontrada = paletas.find((candidata) => candidata.id === id);
  if (!encontrada) throw new Error(`No existe la paleta ${id}`);
  return encontrada;
}

export const aGuiones = (nombre: string) =>
  nombre.replace(/[A-Z]/g, (letra) => `-${letra.toLowerCase()}`);
