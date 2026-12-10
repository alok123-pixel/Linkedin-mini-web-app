import express from 'express';
import { createPost,getAllPosts,getMyPosts,getPostById,updatePost,deletePost} from '../controllers/post.controller.js';
import { protect,authorize } from '../middlewares/auth.middleware.js';
import { handleImageUpload } from '../config/multer.js';

const router = express.Router();


// get all posts with pagination

router.get('/',protect,getAllPosts);

// get logged-in candidate/company own posts
router.get('/my', protect, authorize('candidate', 'company'), getMyPosts);

// get single post by id
router.get('/:id', protect, getPostById);

// creat post

router.post('/',protect,authorize('candidate','company'),handleImageUpload(5, 'image'),createPost);


// update own post
router.put('/:id',protect,authorize('candidate', 'company'),handleImageUpload(5, 'image'), updatePost);


// Delete own post
router.delete('/:id',protect,authorize('candidate','company'),deletePost);


export default router;