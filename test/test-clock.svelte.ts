// Reactive clock source injected into components under test.
export const testClock = $state({ value: Date.now() });
export const clock = () => testClock.value;
