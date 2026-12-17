import { Router } from 'express';
import {
  addFavourite,
  getFavourites,
  removeFavourite,
} from '../controllers/favouritesController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = Router();

router.get('/favourites', requireAuth, getFavourites);
router.post('/favourites', requireAuth, addFavourite);
router.delete('/favourites/:id', requireAuth, removeFavourite);

export default router;
