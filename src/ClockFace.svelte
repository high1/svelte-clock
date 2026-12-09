<script lang="ts">
  import ClockHands from '#src/ClockHands.svelte';
  import { clockFaceId, clockLiveRegionId, clockTimezoneId } from '#src/common';
  import Graduations from '#src/Graduations.svelte';
  import ThemeToggle from '#src/ThemeToggle.svelte';
  import {
    formatTime,
    getNow,
    getSecondsSinceMidnightIn,
    getTimeZone,
    getTimeZones,
    startClock,
  } from '#src/time.svelte';
  import TimezonePicker from '#src/TimezonePicker.svelte';
  import { getTestId } from '#src/utilities';

  $effect(() => startClock());

  let currentZone = $state(getTimeZone());
  const zones = getTimeZones();

  const time = $derived(
    formatTime(getSecondsSinceMidnightIn(getNow(), currentZone)),
  );
</script>

<div
  class="grid grid-rows-[auto_1fr] justify-center gap-2 px-2 pbs-2 pbe-2 block-dvh dark:bg-zinc-800"
  data-testid={getTestId(clockFaceId)}
>
  <div class="flex items-center justify-between gap-2">
    <TimezonePicker
      id={clockTimezoneId}
      {zones}
      value={currentZone}
      onchange={(zone: string) => {
        currentZone = zone;
      }}
      class="grow max-inline-100 min-inline-0"
    />
    <ThemeToggle />
  </div>
  <svg
    viewBox="0 0 200 200"
    class="block-full inline-full"
    role="img"
    aria-labelledby="clock-title"
  >
    <title id="clock-title">Clock</title>
    <image class="translate-5/12 block-1/6 inline-1/6" href="logo.svg" />
    <g class="translate-1/2">
      <circle class="fill-none stroke-zinc-600 dark:stroke-zinc-200" r="98" />
      <Graduations />
    </g>
    <g aria-hidden="true" class="translate-1/2">
      <ClockHands zone={currentZone} />
    </g>
  </svg>
  <p
    aria-live="polite"
    class="sr-only"
    data-testid={getTestId(clockLiveRegionId)}
  >
    {time}
  </p>
</div>
