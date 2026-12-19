// Anglais : tous les dictionnaires partiels réunis (un fichier par groupe d'écrans, 200 lignes maximum chacun).
import { EN_APP } from './en-app.js';
import { EN_CONTENT } from './en-content.js';
import { EN_VIEWS } from './en-views.js';
import { EN_VIEWS2 } from './en-views2.js';
import { EN_PLANS } from './en-plans.js';
import { EN_NEWS } from './en-news.js';

export const EN = {...EN_VIEWS, ...EN_VIEWS2, ...EN_APP, ...EN_CONTENT, ...EN_PLANS, ...EN_NEWS};
