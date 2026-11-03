export interface VsCodeApi<State> {
  postMessage(message: unknown): void;
  getState(): State | undefined;
  setState(state: State): void;
}

declare function acquireVsCodeApi<State>(): VsCodeApi<State>;

let sharedApi: VsCodeApi<unknown> | undefined;

export function getVsCodeApi<State>(): VsCodeApi<State> {
  sharedApi ??= acquireVsCodeApi<unknown>();
  return sharedApi as VsCodeApi<State>;
}
