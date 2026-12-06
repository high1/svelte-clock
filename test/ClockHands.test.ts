import { tick } from 'svelte';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';

import { ANIMATION_DURATION } from '#src/clock-animation.svelte';
import ClockHands from '#src/ClockHands.svelte';
import { clockHourId, clockMinuteId, clockSecondId } from '#src/common';
import { getTimeZone } from '#src/time.svelte';
import { clock, testClock } from '#test/test-clock.svelte';

// The injected test clock is reset to a known value each test, rather than
// inheriting whatever the previous test left behind.
const setTime = (hours = 0, minutes = 0, seconds = 0) => {
  vi.setSystemTime(new Date(2020, 0, 1, hours, minutes, seconds, 0));
  testClock.value = Date.now();
};

beforeEach(() => {
  setTime();
});

// Minute and second hands share the same domain: 0–59 units, 6° per unit.
const minuteSecondCases = [
  [0, 'rotate(0)'],
  [1, 'rotate(6)'],
  [15, 'rotate(90)'],
  [30, 'rotate(180)'],
  [59, 'rotate(354)'],
] as const;

describe('<ClockHands /> in a fixed zone', () => {
  test.each([
    [0, 'rotate(0)'],
    [3, 'rotate(90)'],
    [6, 'rotate(180)'],
    [11, 'rotate(330)'],
  ])('renders hour %i in UTC as %s', async (hours, transform) => {
    testClock.value = Date.UTC(2020, 0, 1, hours, 0, 0, 0);
    const screen = await render(ClockHands, { props: { clock, zone: 'UTC' } });
    expect(
      screen.getByTestId(clockHourId).element().getAttribute('transform'),
    ).toBe(transform);
  });

  test('renders second 15 in UTC', async () => {
    testClock.value = Date.UTC(2020, 0, 1, 0, 0, 15, 0);
    const screen = await render(ClockHands, { props: { clock, zone: 'UTC' } });
    expect(
      screen.getByTestId(clockSecondId).element().getAttribute('transform'),
    ).toBe('rotate(90)');
  });

  test.each(minuteSecondCases)(
    'renders minute %i in UTC as %s',
    async (minutes, transform) => {
      testClock.value = Date.UTC(2020, 0, 1, 0, minutes, 0, 0);
      const screen = await render(ClockHands, {
        props: { clock, zone: 'UTC' },
      });
      expect(
        screen.getByTestId(clockMinuteId).element().getAttribute('transform'),
      ).toBe(transform);
    },
  );

  test.each(minuteSecondCases)(
    'renders second %i in UTC as %s',
    async (seconds, transform) => {
      testClock.value = Date.UTC(2020, 0, 1, 0, 0, seconds, 0);
      const screen = await render(ClockHands, {
        props: { clock, zone: 'UTC' },
      });
      expect(
        screen.getByTestId(clockSecondId).element().getAttribute('transform'),
      ).toBe(transform);
    },
  );
});

describe('<ClockHands />', () => {
  test.each([
    [0, 'rotate(0)'],
    [1, 'rotate(30)'],
    [3, 'rotate(90)'],
    [6, 'rotate(180)'],
    [11, 'rotate(330)'],
    [12, 'rotate(0)'],
  ])('renders hour %i as %s', async (hours, transform) => {
    setTime(hours);
    const screen = await render(ClockHands, {
      props: { clock, zone: getTimeZone() },
    });
    expect(
      screen.getByTestId(clockHourId).element().getAttribute('transform'),
    ).toBe(transform);
  });

  test('defaults to the runtime timezone', async () => {
    setTime(3);
    const screen = await render(ClockHands, {
      props: { clock, zone: getTimeZone() },
    });
    expect(
      screen.getByTestId(clockHourId).element().getAttribute('transform'),
    ).toBe('rotate(90)');
  });
});

describe('<ClockHands /> zone change animation', () => {
  const start = Date.UTC(2020, 0, 1, 0, 0, 0, 0);
  const mid = ANIMATION_DURATION / 5;

  const angleOf = (el: Element) =>
    Number(el.getAttribute('transform')?.split('(')[1]?.split(')')[0]);

  test('animates the hour hand when the zone changes', async () => {
    testClock.value = start;
    const screen = await render(ClockHands, { props: { clock, zone: 'UTC' } });

    expect(
      screen.getByTestId(clockHourId).element().getAttribute('transform'),
    ).toBe('rotate(0)');

    // Europe/Berlin is UTC+1, so the hour hand moves from 0° to 30°.
    await screen.rerender({ clock, zone: 'Europe/Berlin' });
    await tick();

    // Mid-animation: the hand is between the old and the new position.
    testClock.value = start + mid;
    await tick();
    expect(
      screen.getByTestId(clockHourId).element().getAttribute('transform'),
    ).not.toBe('rotate(0)');
    expect(
      screen.getByTestId(clockHourId).element().getAttribute('transform'),
    ).not.toBe('rotate(30)');

    // Animation complete.
    testClock.value = start + ANIMATION_DURATION;
    await tick();
    expect(
      screen.getByTestId(clockHourId).element().getAttribute('transform'),
    ).toBe('rotate(30)');
  });

  test('animates the minute hand when the zone changes', async () => {
    testClock.value = start;
    const screen = await render(ClockHands, { props: { clock, zone: 'UTC' } });

    expect(
      screen.getByTestId(clockMinuteId).element().getAttribute('transform'),
    ).toBe('rotate(0)');

    // Asia/Kathmandu is UTC+5:45, so the minute hand moves from 0° to 270°.
    await screen.rerender({ clock, zone: 'Asia/Kathmandu' });
    await tick();

    testClock.value = start + mid;
    await tick();
    expect(
      screen.getByTestId(clockMinuteId).element().getAttribute('transform'),
    ).not.toBe('rotate(0)');
    expect(
      screen.getByTestId(clockMinuteId).element().getAttribute('transform'),
    ).not.toBe('rotate(270)');

    testClock.value = start + ANIMATION_DURATION;
    await tick();
    expect(angleOf(screen.getByTestId(clockMinuteId).element())).toBeCloseTo(
      270,
      0,
    );
  });

  test('does not animate when switching between zones with the same offset', async () => {
    // France and Germany share the same DST rules (CET/CEST).
    // At 00:00 UTC both show 01:00 (CET, UTC+1 in January).
    testClock.value = start;
    const screen = await render(ClockHands, {
      props: { clock, zone: 'Europe/Paris' },
    });

    expect(
      screen.getByTestId(clockHourId).element().getAttribute('transform'),
    ).toBe('rotate(30)');

    await screen.rerender({ clock, zone: 'Europe/Berlin' });
    await tick();

    testClock.value = start + ANIMATION_DURATION;
    await tick();
    expect(
      screen.getByTestId(clockHourId).element().getAttribute('transform'),
    ).toBe('rotate(30)');
  });

  test('animates forward across zones more than 12h apart', async () => {
    // LA (UTC−8 in January) → Sydney (UTC+11): Sydney is ahead,
    // the hands should advance, not retreat.
    testClock.value = Date.UTC(2020, 0, 1, 12, 0, 0, 0); // 04:00 in LA, 23:00 in Sydney
    const screen = await render(ClockHands, {
      props: { clock, zone: 'America/Los_Angeles' },
    });

    expect(
      screen.getByTestId(clockHourId).element().getAttribute('transform'),
    ).toBe('rotate(120)');

    await screen.rerender({ clock, zone: 'Australia/Sydney' });
    await tick();

    testClock.value = Date.UTC(2020, 0, 1, 12, 0, 0, ANIMATION_DURATION);
    await tick();
    expect(
      screen.getByTestId(clockHourId).element().getAttribute('transform'),
    ).toBe('rotate(330)');
  });

  test('does not animate the minute hand between whole-hour offset zones', async () => {
    testClock.value = Date.UTC(2020, 0, 1, 12, 0, 0, 0); // Belgrade = 13:00, Khandyga = 21:00
    const screen = await render(ClockHands, {
      props: { clock, zone: 'Asia/Khandyga' },
    });

    await screen.rerender({ clock, zone: 'Europe/Belgrade' });
    await tick();

    testClock.value = Date.UTC(2020, 0, 1, 12, 0, 0, 600);
    await tick();
    expect(angleOf(screen.getByTestId(clockMinuteId).element())).toBeCloseTo(
      0,
      0,
    );
  });

  test('redirects a minute-hand animation mid-flight', async () => {
    testClock.value = start;
    const screen = await render(ClockHands, { props: { clock, zone: 'UTC' } });

    // Start animating toward Asia/Kathmandu (UTC+5:45) — minute hand moves.
    await screen.rerender({ clock, zone: 'Asia/Kathmandu' });
    await tick();

    // Mid-flight: minute hand is partway to 270°.
    testClock.value = start + mid;
    await tick();
    expect(
      screen.getByTestId(clockMinuteId).element().getAttribute('transform'),
    ).not.toBe('rotate(0)');

    // Redirect to Asia/Tokyo (UTC+9, on the hour) — minute hand moves back.
    await screen.rerender({ clock, zone: 'Asia/Tokyo' });
    await tick();

    testClock.value = start + mid + ANIMATION_DURATION;
    await tick();
    expect(angleOf(screen.getByTestId(clockMinuteId).element())).toBeCloseTo(
      0,
      0,
    );
  });

  test('redirects the animation when the zone changes mid-animation', async () => {
    testClock.value = start;
    const screen = await render(ClockHands, { props: { clock, zone: 'UTC' } });

    // Start animating toward Europe/Berlin (+1 hour).
    await screen.rerender({ clock, zone: 'Europe/Berlin' });
    await tick();

    // Berlin is on the hour — the minute hand does not move.
    testClock.value = start + mid;
    await tick();
    expect(
      screen.getByTestId(clockMinuteId).element().getAttribute('transform'),
    ).toBe('rotate(0)');

    // Redirect to Asia/Kathmandu (UTC+5:45) — minute hand moves.
    await screen.rerender({ clock, zone: 'Asia/Kathmandu' });
    await tick();

    testClock.value = start + mid + ANIMATION_DURATION;
    await tick();
    expect(angleOf(screen.getByTestId(clockMinuteId).element())).toBeCloseTo(
      270,
      0,
    );
  });
});
