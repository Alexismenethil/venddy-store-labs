import { BuscarNegocioPorSubdominioCasoUso } from '../../../src/modulos/plataforma/aplicacion/buscar-negocio-por-subdominio.caso-uso';
import type { Negocio } from '../../../src/modulos/plataforma/dominio/negocio';
import { esSubdominioValido } from '../../../src/modulos/plataforma/dominio/subdominio';

const NEGOCIOS: Negocio[] = [
  {
    id: 'n1',
    nombre: 'Dulce Portal',
    subdominio: 'dulce-portal',
    estado: 'activo',
    tipo: 'cafeteria',
    pagadoHasta: '2027-01-11',
    correoDelDueno: null,
    creadoEn: new Date('2026-12-11T12:00:00Z'),
  },
  {
    id: 'n2',
    nombre: 'Cerrado',
    subdominio: 'cerrado-temporal',
    estado: 'suspendido',
    tipo: 'cafeteria',
    pagadoHasta: '2027-01-11',
    correoDelDueno: null,
    creadoEn: new Date('2026-12-11T12:00:00Z'),
  },
];

function repositorio() {
  const buscarPorSubdominio = jest.fn(
    async (subdominio: string) =>
      NEGOCIOS.find((negocio) => negocio.subdominio === subdominio) ?? null,
  );
  return { buscarPorSubdominio };
}

describe('Formato del subdominio', () => {
  test('acepta de 3 a 63 letras minúsculas, dígitos y guiones internos', () => {
    for (const valido of ['abc', 'dulce-portal', 'cafe-2', 'a'.repeat(63)]) {
      expect(esSubdominioValido(valido)).toBe(true);
    }
    for (const invalido of [
      'ab',
      'a'.repeat(64),
      'Dulce_Portal',
      '-abc',
      'abc-',
      'dulce portal',
      'ñandu',
    ]) {
      expect(esSubdominioValido(invalido)).toBe(false);
    }
  });
});

describe('Búsqueda por subdominio', () => {
  test('devuelve solo negocios activos y sin su estado', async () => {
    const negocios = repositorio();
    const buscar = new BuscarNegocioPorSubdominioCasoUso(negocios);

    await expect(buscar.ejecutar('dulce-portal')).resolves.toEqual({
      id: 'n1',
      nombre: 'Dulce Portal',
      subdominio: 'dulce-portal',
      tipo: 'cafeteria',
    });
    await expect(buscar.ejecutar('cerrado-temporal')).resolves.toBeNull();
    await expect(buscar.ejecutar('no-registrado')).resolves.toBeNull();
  });

  test('no consulta el registro con un formato inválido', async () => {
    const negocios = repositorio();

    await expect(
      new BuscarNegocioPorSubdominioCasoUso(negocios).ejecutar('Dulce_Portal'),
    ).resolves.toBeNull();
    expect(negocios.buscarPorSubdominio).not.toHaveBeenCalled();
  });
});
