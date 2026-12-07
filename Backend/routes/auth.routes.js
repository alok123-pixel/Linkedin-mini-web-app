import express from 'express';
import {register, login, adminLogin, getCurrentUser, refreshToken, logout, forgotPassword, resetPassword} from '../controllers/auth/auth.controller.js';
import { protect } from '../middlewares/auth.middleware.js';

const router = express.Router();

// register route
router.post('/register',register);

// login route
router.post('/login', login);

// admin login route
router.post('/admin/login', adminLogin);

// get currently authenticated user
router.get('/me', protect, getCurrentUser);

// refresh token route
router.post('/refresh',refreshToken);

// logout route
router.post('/logout',logout);

// forgot & reset password routes
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);


export default router;