export interface DisposableLike {
  dispose(): void;
}

export type Listener<T> = (event: T) => void;

/**
 * Small, dependency-free event emitter shared by the core and the public API.
 * It deliberately avoids importing `vscode` so the core stays testable.
 */
export class Emitter<T> implements DisposableLike {
  private readonly listeners = new Set<Listener<T>>();

  readonly event = (listener: Listener<T>): DisposableLike => {
    this.listeners.add(listener);
    return {
      dispose: (): void => {
        this.listeners.delete(listener);
      },
    };
  };

  fire(event: T): void {
    for (const listener of [...this.listeners]) {
      try {
        listener(event);
      } catch (error) {
        console.error('[log-lens] event listener failed', error);
      }
    }
  }

  dispose(): void {
    this.listeners.clear();
  }
}
