import { IDS_DE_PALETA, type IdDePaleta, PALETAS, type Paleta } from '../dominio/tema/paletas';
import { resolverTema, type TemaResuelto } from '../dominio/tema/tema';

export interface PaletaPublicada extends Paleta {
  id: IdDePaleta;
  tema: TemaResuelto;
}

export class ConsultarPaletasCasoUso {
  ejecutar(): PaletaPublicada[] {
    return IDS_DE_PALETA.map((id) => ({
      id,
      ...PALETAS[id],
      tema: resolverTema({ paleta: id }).tema,
    }));
  }
}
