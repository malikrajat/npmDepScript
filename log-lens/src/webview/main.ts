import './styles.css';
import { LogLensApp, type PersistedState } from './app';
import { getVsCodeApi } from './vscodeApi';

const root = document.getElementById('root');
if (root !== null) {
  const api = getVsCodeApi<PersistedState>();
  new LogLensApp(root, api).start();
}
