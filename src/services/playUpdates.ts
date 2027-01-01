export type UpdateState = {
  status: 'idle' | 'checking' | 'current' | 'available' | 'error';
  version: number;
  hidden: boolean;
};

export function createUpdateCheck(
  query: () => Promise<number>,
  installed: number,
  storage: { read(): number; write(version: number): void },
) {
  const listeners = new Set<() => void>();
  let state: UpdateState = { status: 'idle', version: 0, hidden: false };
  let checkedAt: number | undefined;
  let dismissed = 0;
  try {
    dismissed = storage.read();
  } catch {
    /* Session-only dismissal. */
  }
  function publish(next: UpdateState) {
    state = next;
    listeners.forEach((listener) => listener());
  }
  return {
    snapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    dismiss() {
      if (state.status !== 'available') return;
      dismissed = state.version;
      publish({ ...state, hidden: true });
      try {
        storage.write(dismissed);
      } catch {
        /* Keep the in-memory preference. */
      }
    },
    async check(manual = false) {
      if (state.status === 'checking') return;
      const elapsed = Date.now() - (checkedAt ?? 0);
      const delay = state.status === 'error' ? 60_000 : 15 * 60_000;
      if (!manual && checkedAt !== undefined && elapsed >= 0 && elapsed < delay)
        return;
      publish({ ...state, status: 'checking' });
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const version = await Promise.race([
          query(),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error('Play timeout')), 12000);
          }),
        ]);
        if (!Number.isSafeInteger(version) || version < 0)
          throw Error('Invalid Play response');
        const available = version > installed;
        publish({
          status: available ? 'available' : 'current',
          version,
          hidden: version === dismissed,
        });
      } catch {
        publish({ status: 'error', version: 0, hidden: false });
      } finally {
        clearTimeout(timer);
        checkedAt = Date.now();
      }
    },
  };
}
