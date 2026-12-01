import {
  esPinSimple,
  puede,
  type Rol,
  tiposDeOperacion,
  venceSesion,
} from '../../src/modulos/administracion/dominio/acceso';
import { ResumidorDePinScrypt } from '../../src/modulos/administracion/infraestructura/resumidor-de-pin.scrypt';

test('Matriz de permisos completa', () => {
  const matriz: Record<Rol, boolean[]> = {
    administrador: [true, true, true, true, true, true, true],
    caja: [true, true, true, false, false, false, false],
    preparacion: [true, false, false, false, false, false, false],
  };
  for (const rol of Object.keys(matriz) as Rol[]) {
    expect(tiposDeOperacion.map((operacion) => puede(rol, operacion))).toEqual(matriz[rol]);
  }
});

test('rechaza secuencias ascendentes, descendentes y dígitos iguales', () => {
  for (const pin of ['000000', '777777', '123456', '234567', '987654', '012345'])
    expect(esPinSimple(pin)).toBe(true);
  expect(esPinSimple('582941')).toBe(false);
});

test('una sesión dura doce horas', () => {
  const inicio = Date.parse('2026-11-29T13:00:00Z');
  expect(venceSesion(new Date(inicio)).toISOString()).toBe('2026-11-30T01:00:00.000Z');
});

test('scrypt compara el PIN y respeta el costo versionado', async () => {
  const resumidor = new ResumidorDePinScrypt();
  const resumen = await resumidor.resumir('582941');
  expect(resumen).toMatch(/^scrypt\$16384\$8\$1\$[\w-]{22}\$[\w-]{43}$/);
  await expect(resumidor.coincide('582941', resumen)).resolves.toBe(true);
  await expect(resumidor.coincide('924817', resumen)).resolves.toBe(false);
  const conOtroCosto = await new ResumidorDePinScrypt(4096).resumir('582941');
  await expect(resumidor.coincide('582941', conOtroCosto)).resolves.toBe(true);
  await expect(resumidor.coincide('582941', 'resumen-invalido')).resolves.toBe(false);
});
