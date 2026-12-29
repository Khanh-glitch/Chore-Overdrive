import './fusion.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import MainApp from './App';
import TowerApp from './tower/App';
import './tower/index.css';
const App=location.hash.startsWith('#tower')?TowerApp:MainApp;
if(App===TowerApp) document.documentElement.classList.add('tower-mode');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

import './comic.css';
