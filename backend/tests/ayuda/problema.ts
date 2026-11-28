import type { Response } from 'supertest';

export function esperarProblema(respuesta: Response, estado: number, codigo: string) {
  expect(respuesta.status).toBe(estado);
  expect(respuesta.headers['content-type']).toMatch(/^application\/problem\+json/);
  expect(respuesta.body).toMatchObject({
    type: `https://venddy.store/problemas/${codigo}`,
    status: estado,
    codigo,
    idSolicitud: respuesta.headers['x-request-id'],
  });
  expect(respuesta.body.title).toEqual(expect.any(String));
}
