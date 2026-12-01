import express, { type RequestHandler, Router } from 'express';
import { ErrorDeDominio } from '../../../compartido/dominio/errores';
import { rutaNoEncontrada } from '../../../compartido/presentacion/manejador-de-errores';
import { ProblemaHttp } from '../../../compartido/presentacion/problema';
import type { AdministrarCatalogo } from '../aplicacion/administracion-del-catalogo';
import type { GuardarFoto } from '../aplicacion/guardar-foto';
import { BASE_DE_CATALOGO, type ProteccionDeCatalogo } from './catalogo.rutas';

const binario = express.raw({
  type: ['image/jpeg', 'image/png', 'image/webp'],
  limit: '8mb',
  inflate: false,
});
const leerFoto: RequestHandler = (req, res, next) => {
  binario(req, res, (error?: { type?: string }) => {
    next(
      error?.type === 'entity.too.large'
        ? new ProblemaHttp({
            estado: 413,
            codigo: 'foto-demasiado-grande',
            titulo: 'La foto supera los 8 MB',
          })
        : error,
    );
  });
};

export function rutasDeFotos(
  catalogo: AdministrarCatalogo,
  guardar: GuardarFoto,
  { reglas, negocioAutenticado: negocio }: ProteccionDeCatalogo,
) {
  const rutas = Router();
  const destinos = [
    ['productos/:id/foto', 'producto'],
    ['sabores/:id/foto', 'sabor'],
    ['tema/foto-de-fondo', 'fondo'],
  ] as const;
  for (const [ruta, tipo] of destinos) {
    const path = `${BASE_DE_CATALOGO}/${ruta}`;
    rutas.put(path, ...reglas, leerFoto, async (req, res) => {
      if (!Buffer.isBuffer(req.body) || !req.body.length)
        throw new ErrorDeDominio('regla-incumplida', 'foto-no-valida', 'Selecciona una imagen.');
      res.json(
        await guardar.ejecutar(
          negocio(res),
          tipo,
          String(req.params.id ?? '').toLowerCase(),
          req.body,
        ),
      );
    });
    rutas.delete(path, ...reglas, async (req, res) => {
      await catalogo.guardarFoto(
        negocio(res),
        tipo,
        String(req.params.id ?? '').toLowerCase(),
        null,
      );
      res.sendStatus(204);
    });
  }
  return rutas;
}

export function servirFotos(directorio: string, rutaValida: RegExp) {
  const rutas = Router();
  const archivos = express.static(directorio, {
    index: false,
    dotfiles: 'deny',
    redirect: false,
    immutable: true,
    maxAge: '1y',
    setHeaders(res) {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  });
  rutas.use(
    '/fotos',
    (req, res, next) => {
      if (!rutaValida.test(req.path)) return rutaNoEncontrada(req, res, next);
      archivos(req, res, next);
    },
    rutaNoEncontrada,
  );
  return rutas;
}
