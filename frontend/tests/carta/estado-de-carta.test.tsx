import { act, fireEvent, render, screen } from '@testing-library/react';
import { CartaDespertando } from '@/app/carta/[subdominio]/carta-despertando';
import { leerCarta } from '@/app/carta/[subdominio]/leer-carta';
import { consultarCarta, ErrorDeLaApi } from '@/lib/api';

const mockEnrutador = { refresh: jest.fn() };
const fetchSimulado = jest.fn();
const fetchOriginal = globalThis.fetch;

jest.mock('next/navigation', () => ({ useRouter: () => mockEnrutador }));
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  consultarCarta: jest.fn(),
}));

beforeEach(() => {
  jest.useFakeTimers();
  globalThis.fetch = fetchSimulado;
});

afterEach(() => {
  jest.useRealTimers();
  globalThis.fetch = fetchOriginal;
  fetchSimulado.mockReset();
  mockEnrutador.refresh.mockReset();
});

function apiDetenida() {
  return fetchSimulado.mockRejectedValue(new TypeError('fetch failed: ECONNREFUSED'));
}

test('API sin respuesta', async () => {
  jest.mocked(consultarCarta).mockRejectedValueOnce(new TypeError('Error técnico interno'));
  await expect(leerCarta('dulce-portal')).resolves.toEqual({ estado: 'no-disponible' });

  apiDetenida();
  render(<CartaDespertando />);
  await act(() => jest.advanceTimersByTimeAsync(30_000));

  expect(screen.getByRole('heading', { name: 'Despertando la carta…' })).toBeVisible();
  expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
  expect(screen.getByRole('status')).toHaveTextContent('Se abrirá sola');
  expect(screen.queryByRole('heading', { name: 'No pudimos cargar la carta' })).toBeNull();
  expect(screen.queryByText(/Error técnico|ECONNREFUSED/)).toBeNull();
});

test('API que despierta', async () => {
  apiDetenida().mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce({ ok: true });
  render(<CartaDespertando />);
  await act(() => jest.advanceTimersByTimeAsync(2_999));
  expect(mockEnrutador.refresh).not.toHaveBeenCalled();
  expect(fetchSimulado).toHaveBeenCalledTimes(1);

  await act(() => jest.advanceTimersByTimeAsync(1));
  await act(() => jest.advanceTimersByTimeAsync(90_000));

  expect(mockEnrutador.refresh).toHaveBeenCalledTimes(1);
  expect(fetchSimulado).toHaveBeenLastCalledWith(
    expect.any(URL),
    expect.objectContaining({ cache: 'no-store', signal: expect.any(AbortSignal) }),
  );
  expect(fetchSimulado.mock.calls.map(([url]) => String(url))).toEqual([
    'http://localhost:4000/salud/en-vivo',
    'http://localhost:4000/salud/en-vivo',
  ]);
});

test('API que no despierta', async () => {
  apiDetenida().mockImplementationOnce(
    (_url, { signal }: RequestInit) =>
      new Promise((_resolver, rechazar) => {
        signal?.addEventListener('abort', () => rechazar(signal.reason), { once: true });
      }),
  );
  render(<CartaDespertando />);
  await act(() => jest.advanceTimersByTimeAsync(89_000));
  expect(screen.getByRole('heading', { name: 'Despertando la carta…' })).toBeVisible();
  expect(fetchSimulado).toHaveBeenCalledTimes(1);

  await act(() => jest.advanceTimersByTimeAsync(1_000));

  expect(fetchSimulado.mock.calls[0]?.[1].signal.aborted).toBe(true);
  expect(screen.getByRole('heading', { name: 'No pudimos cargar la carta' })).toBeVisible();
  expect(screen.queryByText(/ECONNREFUSED/)).toBeNull();
  expect(mockEnrutador.refresh).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  expect(screen.getByRole('heading', { name: 'Despertando la carta…' })).toBeVisible();
});

test('avisa si la carta sigue sin cargar después de recargarla', async () => {
  fetchSimulado.mockResolvedValue({ ok: true });
  render(<CartaDespertando />);

  await act(() => jest.advanceTimersByTimeAsync(0));

  expect(mockEnrutador.refresh).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('heading', { name: 'No pudimos cargar la carta' })).toBeVisible();

  fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
  expect(screen.getByRole('heading', { name: 'Despertando la carta…' })).toBeVisible();
  await act(() => jest.advanceTimersByTimeAsync(0));

  expect(mockEnrutador.refresh).toHaveBeenCalledTimes(2);
  expect(screen.getByRole('heading', { name: 'No pudimos cargar la carta' })).toBeVisible();
});

test.each([400, 404])('clasifica el %i de la API como carta no encontrada', async (estado) => {
  jest.mocked(consultarCarta).mockRejectedValueOnce(new ErrorDeLaApi(estado));
  await expect(leerCarta('dulce-portal')).resolves.toEqual({ estado: 'no-encontrada' });
});

test.each([429, 500, 503])('permite reintentar después del %i de la API', async (estado) => {
  jest.mocked(consultarCarta).mockRejectedValueOnce(new ErrorDeLaApi(estado));
  await expect(leerCarta('dulce-portal')).resolves.toEqual({ estado: 'no-disponible' });
});
