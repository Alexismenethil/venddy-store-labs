import { type PreferenciasDeTema, type ResultadoDelTema, resolverTema } from '../dominio/tema/tema';

export class PrevisualizarTemaCasoUso {
  ejecutar(preferencias: PreferenciasDeTema): ResultadoDelTema {
    return resolverTema(preferencias);
  }
}
