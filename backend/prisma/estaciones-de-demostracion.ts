import type { Prisma } from '../src/generated/prisma/client';

export async function sembrarEstaciones(
  tx: Prisma.TransactionClient,
  negocioId: string,
  subdominio: string,
  id: (clave: string) => string,
) {
  await tx.estacion.createMany({
    data: [{ negocioId, nombre: 'Cocina', orden: 0 }],
    skipDuplicates: true,
  });
  const cocina = await tx.estacion.findUniqueOrThrow({
    where: { negocioId_orden: { negocioId, orden: 0 } },
  });
  const estaciones = [{ id: cocina.id, persona: 'María', secciones: [] as string[] }];
  if (subdominio === 'dulce-portal') {
    await tx.estacion.createMany({
      data: [{ negocioId, nombre: 'Barra', orden: 1 }],
      skipDuplicates: true,
    });
    const barra = await tx.estacion.findUniqueOrThrow({
      where: { negocioId_orden: { negocioId, orden: 1 } },
    });
    estaciones[0]?.secciones.push('crepes-dulces', 'salados');
    estaciones.push({ id: barra.id, persona: 'Jorge', secciones: ['helados', 'bebidas'] });
  }
  for (const { id: estacionId, persona, secciones } of estaciones) {
    await tx.seccionEnEstacion.createMany({
      data: secciones.map((seccion) => ({
        negocioId,
        estacionId,
        seccionId: id(`seccion:${seccion}`),
      })),
      skipDuplicates: true,
    });
    await tx.personalEnEstacion.createMany({
      data: [{ negocioId, estacionId, personalId: id(`personal:${persona}`) }],
      skipDuplicates: true,
    });
  }
}
