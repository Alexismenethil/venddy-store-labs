import configuracion from '../../lighthouserc.json';

test('Umbrales de Lighthouse', () => {
  const { collect, assert, upload } = configuracion.ci;
  expect(collect).toMatchObject({
    numberOfRuns: 3,
    url: ['http://dulce-portal.localhost:3000/', 'http://cafe-alameda.localhost:3000/'],
  });
  expect(collect.settings).toMatchObject({ formFactor: 'mobile', throttlingMethod: 'devtools' });
  expect(assert.assertions).toEqual({
    'largest-contentful-paint': ['error', { maxNumericValue: 2500, aggregationMethod: 'median' }],
    'categories:accessibility': ['error', { minScore: 0.9, aggregationMethod: 'median' }],
  });
  expect(upload).toEqual({ target: 'filesystem', outputDir: '.lighthouseci' });
});
