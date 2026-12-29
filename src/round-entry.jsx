import Round from './pages/Round.jsx';
import { mountPage } from './mount-page.jsx';

void mountPage(Round,() => import('./runtime/round.mjs'));
