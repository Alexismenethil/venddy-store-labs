import { execFileSync } from 'node:child_process';
import path from 'node:path';
import {
  exigirBaseDePruebas,
  exigirMismaBase,
  URL_PRUEBAS_APP,
  URL_PRUEBAS_PROPIETARIO,
} from './entorno-de-pruebas';

export default function prepararBaseDePruebas(): void {
  exigirBaseDePruebas(URL_PRUEBAS_APP);
  exigirBaseDePruebas(URL_PRUEBAS_PROPIETARIO);
  exigirMismaBase(URL_PRUEBAS_APP, URL_PRUEBAS_PROPIETARIO);
  execFileSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
    cwd: path.resolve(__dirname, '..', '..'),
    env: { ...process.env, DATABASE_URL_PROPIETARIO: URL_PRUEBAS_PROPIETARIO },
    stdio: 'pipe',
  });
}
