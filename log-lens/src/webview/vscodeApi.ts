export interface VsCodeWebviewApi<TState> {
  postMessage(message: unknown): void;
  getState(): TState | undefined;
  setState(state: TState): void;
}

declare function acquireVsCodeApi<TState>(): VsCodeWebviewApi<TState>;

export function getVsCodeApi<TState>(): VsCodeWebviewApi<TState> {
  return acquireVsCodeApi<TState>();
}
