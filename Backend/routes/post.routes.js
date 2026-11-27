import express from 'express';
import { createPost,getAllPosts,updatePost,deletePost} from '../controllers/post.controller.js';
import { protect,authorize } from '../middlewares/auth.middleware.js';

const router = express.Router();


// get all posts with pagination

router.get('/',protect,getAllPosts);

// creat post

router.post('/',protect,authorize('candidate','company'),createPost);


// update own post
router.put('/:id',protect,authorize('candidate', 'company'), updatePost);


// Delete own post
router.delete('/:id',protect,authorize('candidate','company'),deletePost);


export default router;