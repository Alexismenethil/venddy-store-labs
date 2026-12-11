import { crearAltaDelAdministrador } from '../../src/modulos/administracion/aplicacion/contratos-de-plataforma';

test('rechaza el PIN simple antes de resumirlo', async () => {
  const resumir = jest.fn();
  const alta = crearAltaDelAdministrador({ crear: jest.fn() }, { resumir });

  await expect(alta.preparar({ nombre: 'Rosa', pin: '123456' })).rejects.toMatchObject({
    codigo: 'pin-demasiado-simple',
  });
  expect(resumir).not.toHaveBeenCalled();
});
