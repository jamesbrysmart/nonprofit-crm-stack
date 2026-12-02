import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  recomputeRollups: vi.fn(),
  recomputeAllRollups: vi.fn(),
}));

vi.mock('src/core-api/rate-limit-retry', () => ({ createCoreApiClient: () => ({}) }));
vi.mock('src/rollups/recompute-rollups', async (original) => ({
  ...(await original<typeof import('src/rollups/recompute-rollups')>()),
  recomputeRollups: mocks.recomputeRollups,
  recomputeAllRollups: mocks.recomputeAllRollups,
}));

import { recomputeRollupsHandler } from 'src/logic-functions/recompute-rollups';

const call = (body: Record<string, unknown> | null) =>
  recomputeRollupsHandler({ body } as Parameters<typeof recomputeRollupsHandler>[0]);

describe('recompute-rollups', () => {
  beforeEach(() => {
    mocks.recomputeRollups.mockReset().mockResolvedValue({});
    mocks.recomputeAllRollups.mockReset().mockResolvedValue({});
  });

  it('recomputes every rollup across the workspace by default', async () => {
    await expect(call(null)).resolves.toMatchObject({ mode: 'full' });
    expect(mocks.recomputeAllRollups).toHaveBeenCalledWith({}, [
      'donor',
      'company',
      'appeal',
      'appealSource',
    ]);
  });

  it('limits a full recompute to the chosen rollups', async () => {
    await call({ rollups: ['company'] });

    expect(mocks.recomputeAllRollups).toHaveBeenCalledWith({}, ['company']);
  });

  it('recomputes only the given records of the chosen rollups', async () => {
    await expect(
      call({ rollups: ['donor', 'appeal'], donorIds: [' p1 ', 'p1'], appealIds: ['a1'], companyIds: ['c1'] }),
    ).resolves.toMatchObject({ mode: 'targeted' });
    expect(mocks.recomputeRollups).toHaveBeenCalledWith({}, {
      donorId: ['p1'],
      appealId: ['a1'],
    });
  });

  it('rejects an unknown rollup', async () => {
    await expect(call({ rollups: ['household'] })).rejects.toThrow('Unknown rollup household');
    expect(mocks.recomputeAllRollups).not.toHaveBeenCalled();
  });
});
