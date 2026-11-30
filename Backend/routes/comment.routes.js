import express from 'express';
import { getPostComments,addComment,delteComment } from '../controllers/comment.controller.js';
import { protect,authorize } from '../middlewares/auth.middleware.js';


const router = express.Router();

// Add comment to a post

router.post('/:id/comments',protect,authorize('candidate','company'),addComment);


// Get comments for a post

router.get('/:id/comments',protect, getPostComments);


// Delete own comment

router.delete('/comments/:commentId',protect,authorize('candidate','company'),delteComment)


export default router;