import express from 'express';
import {register, login, refreshToken, logout} from '../controllers/auth/auth.controller.js';

const router = express.Router();

// register route
router.post('/register',register);

// login route
router.post('/login', login);

// refresh token route
router.post('/refresh',refreshToken);

// logout route
router.post('/logout',logout);


export default router;