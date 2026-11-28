import { ConsultarPaletasCasoUso } from './aplicacion/consultar-paletas.caso-uso';
import { PrevisualizarTemaCasoUso } from './aplicacion/previsualizar-tema.caso-uso';
import { rutasDeTemas } from './presentacion/temas.rutas';

export function crearModuloCatalogo() {
  return {
    rutas: rutasDeTemas(new ConsultarPaletasCasoUso(), new PrevisualizarTemaCasoUso()),
  };
}
