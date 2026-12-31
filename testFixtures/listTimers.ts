// FlatList schedules later cell updates. Let the test renderer advance those
// timers inside act, keeping the real clock and promises for storage and SRS.
export function setUpListTimers() {
  beforeEach(() => {
    jest.useFakeTimers({
      doNotFake: [
        'Date',
        'nextTick',
        'queueMicrotask',
        'performance',
        'setImmediate',
        'clearImmediate',
      ],
    });
  });
  afterEach(() => {
    jest.useRealTimers();
  });
}
