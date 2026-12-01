import { Router } from 'express';
import type { InformeDeSalud } from '../aplicacion/consultar-salud.caso-uso';
import { ProblemaHttp } from './problema';

export interface ConsultaDeSalud {
  ejecutar(): Promise<InformeDeSalud>;
}

export function rutasDeSalud(consultarSalud: ConsultaDeSalud, version: string): Router {
  const rutas = Router();

  rutas.get('/salud/en-vivo', (_req, res) => {
    res.json({ estado: 'en-vivo', version });
  });

  rutas.get('/salud/listo', async (_req, res) => {
    const informe = await consultarSalud.ejecutar();
    if (!informe.listo) {
      throw new ProblemaHttp({
        estado: 503,
        codigo: 'servicio-no-disponible',
        titulo: 'Servicio no disponible',
        detalle: 'Una dependencia no responde; reintenta en unos segundos.',
      });
    }
    res.json({ estado: 'listo', dependencias: informe.dependencias });
  });

  return rutas;
}
