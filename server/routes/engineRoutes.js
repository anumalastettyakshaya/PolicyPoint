import { Router } from 'express';
import { handlers } from './engineHandlers.js';

// Mounted at /api/engine (see server/index.js)
const router = Router();
router.get('/catalogue', handlers.catalogue);          // web view-model of the 14 official products
router.get('/catalogue/native', handlers.nativeCatalogue);
router.post('/validate', handlers.validate);
router.post('/evaluate', handlers.evaluate);
router.post('/slider-config', handlers.sliderConfig);
router.post('/quote', handlers.quote);
router.post('/simulate-event', handlers.simulateEvent);

export default router;
