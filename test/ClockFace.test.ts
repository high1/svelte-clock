import { describe, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

import ClockFace from '#src/ClockFace.svelte';
import { clockFaceId, clockLiveRegionId, clockTimezoneId } from '#src/common';

describe('<ClockFace />', () => {
  test('renders clock face', async () => {
    const screen = await render(ClockFace);
    expect(screen.getByTestId(clockFaceId)).toBeInTheDocument();
  });

  test('renders live region announcing the time', async () => {
    const screen = await render(ClockFace);
    expect(screen.getByTestId(clockLiveRegionId)).toBeInTheDocument();
    expect(screen.getByTestId(clockLiveRegionId)).toHaveAttribute(
      'aria-live',
      'polite',
    );
  });

  test('unmounts clock face', async () => {
    const screen = await render(ClockFace);
    await screen.unmount();
    expect(screen.getByTestId(clockFaceId)).not.toBeInTheDocument();
  });
  test('cancels the animation frame on unmount', async () => {
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame');
    const screen = await render(ClockFace);
    await screen.unmount();
    expect(cancelSpy).toHaveBeenCalled();
    cancelSpy.mockRestore();
  });
});

describe('<ClockFace /> zone selection', () => {
  test('updates the displayed zone when a new zone is selected', async () => {
    const screen = await render(ClockFace);

    const initialZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const selectedZone =
      initialZone === 'Pacific/Auckland' ? 'UTC' : 'Pacific/Auckland';
    const expectedLabel =
      selectedZone === 'Pacific/Auckland' ? 'Auckland' : 'UTC';

    const trigger = document.getElementById(clockTimezoneId);
    trigger?.click();

    await screen.getByText(expectedLabel).click();

    expect(trigger?.textContent ?? '').toContain(expectedLabel);
  });
});
