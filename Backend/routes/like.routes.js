import express from 'express'
import { likePost, unlikePost } from '../controllers/like.controller.js'
import { protect,authorize } from '../middlewares/auth.middleware.js'

const router = express.Router();


// like a post

router.post('/:id/like', protect, authorize('candidate', 'company'),likePost)


//unlike a post

router.delete('/:id/like',protect,authorize('candidate','company'), unlikePost)


export default router;