import Game from './pages/Game.jsx';
import { mountPage } from './mount-page.jsx';

void mountPage(Game,() => import('./runtime/game.mjs'));
