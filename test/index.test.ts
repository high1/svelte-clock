import { mount } from 'svelte';
import { describe, expect, test, vi } from 'vitest';

vi.mock('svelte', { spy: true });

describe('index', () => {
  test('mount was called', async () => {
    await import('#src/index');
    expect(mount).toHaveBeenCalledWith(expect.any(Function), {
      target: document.body,
    });
  });
});
