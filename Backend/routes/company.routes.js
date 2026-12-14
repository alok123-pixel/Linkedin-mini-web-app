import express from 'express';
import {
  createCompanyProfile,
  getCompanyDirectory,
  getMyCompanyProfile,
  updateCompanyProfile,
} from '../controllers/company.controller.js';
import { protect,authorize } from '../middlewares/auth.middleware.js';


const router = express.Router();

// search parent companies directory
router.get('/directory', protect, authorize('company'), getCompanyDirectory);


// create company profile

router.post('/',protect,authorize('company'),createCompanyProfile);

// get own profile

router.get('/me',protect,authorize('company'),getMyCompanyProfile);

// update own profile

router.put('/me',protect,authorize('company'),updateCompanyProfile);


export default router;