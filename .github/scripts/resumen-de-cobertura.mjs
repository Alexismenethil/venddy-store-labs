import { existsSync, readFileSync } from 'node:fs';

const [titulo, archivo] = process.argv.slice(2);
const MEDIDAS = { lines: 'Líneas', statements: 'Sentencias', branches: 'Ramas', functions: 'Funciones' };

if (!archivo || !existsSync(archivo)) {
  console.log(`### Cobertura · ${titulo}\n\nNo se generó el reporte de cobertura.`);
} else {
  const { total } = JSON.parse(readFileSync(archivo, 'utf8'));
  const filas = Object.entries(MEDIDAS).map(
    ([medida, nombre]) =>
      `| ${nombre} | ${total[medida].pct.toFixed(2)} % | ${total[medida].covered} de ${total[medida].total} |`,
  );
  console.log(
    [`### Cobertura · ${titulo}`, '', '| Medida | Cobertura | Cubiertas |', '|---|---:|---:|', ...filas].join(
      '\n',
    ),
  );
}
