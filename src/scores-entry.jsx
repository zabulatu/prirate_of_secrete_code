import Scores from './pages/Scores.jsx';
import { mountPage } from './mount-page.jsx';

void mountPage(Scores,() => import('./runtime/scores.mjs'));
