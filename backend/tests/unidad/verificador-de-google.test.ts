import { generateKeyPairSync } from 'node:crypto';
import { VerificadorLocal } from '../../src/modulos/fidelidad/infraestructura/verificador-local';
import { googleDePrueba } from '../ayuda/google-de-prueba';

test('acepta la credencial y guarda las llaves según su vigencia', async () => {
  const google = googleDePrueba();
  let ahora = Date.now();
  const verificador = google.verificador(() => ahora);
  await expect(verificador.verificar(google.credencial())).resolves.toEqual({
    proveedor: 'google',
    sujeto: '109876543210',
    correo: 'valeria.rios@example.com',
    nombre: 'Valeria Ríos',
    foto: 'https://lh3.googleusercontent.com/a/valeria',
  });
  await verificador.verificar(google.credencial({ name: '  ', picture: 'http://inseguro' }));
  expect(google.descargas).toHaveLength(1);
  ahora += 3_601_000;
  const sinNombre = await verificador.verificar(
    google.credencial({ name: undefined, picture: undefined, exp: ahora / 1000 + 60 }),
  );
  expect(sinNombre).toMatchObject({ nombre: 'valeria.rios', foto: null });
  expect(google.descargas).toHaveLength(2);
});

test('rechaza credenciales mal formadas, futuras o firmadas con otra llave', async () => {
  const google = googleDePrueba();
  const verificador = google.verificador();
  const ajena = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
  const futuro = Math.floor(Date.now() / 1000) + 3_600;
  for (const credencial of [
    'a.b',
    'a.b.c.d',
    `${Buffer.from('[1]').toString('base64url')}.e30.firma`,
    google.credencial({ nbf: futuro }),
    google.credencial({}, { llave: ajena }),
    google.credencial({ sub: 42 }),
  ])
    await expect(verificador.verificar(credencial)).resolves.toBeNull();
});

test('sin llaves disponibles rechaza y vuelve a intentar después', async () => {
  const google = googleDePrueba();
  let ahora = Date.now();
  const verificador = google.verificador(() => ahora);
  google.fallarDescargas();
  await expect(verificador.verificar(google.credencial())).resolves.toBeNull();
  await expect(verificador.verificar(google.credencial())).resolves.toBeNull();
  expect(google.descargas).toHaveLength(1);
  ahora += 61_000;
  await verificador.verificar(google.credencial());
  expect(google.descargas).toHaveLength(2);
});

test('el proveedor local acepta solo correos de prueba', async () => {
  const local = new VerificadorLocal();
  const credencial = (datos: unknown) =>
    `local.${Buffer.from(JSON.stringify(datos)).toString('base64url')}`;
  await expect(
    local.verificar(credencial({ correo: ' Diego@Correo.TEST ', nombre: 'Diego' })),
  ).resolves.toEqual({
    proveedor: 'local',
    sujeto: 'local:diego@correo.test',
    correo: 'diego@correo.test',
    nombre: 'Diego',
    foto: null,
  });
  for (const otra of [
    credencial({ correo: 'diego@gmail.com' }),
    credencial({ nombre: 'Sin correo' }),
    'local.no-es-json',
    'google.token',
  ])
    await expect(local.verificar(otra)).resolves.toBeNull();
});
