import express from 'express';
import { createCompanyProfile,getMyCompanyProfile,updateCompanyProfile } from '../controllers/company.controller.js';
import { protect,authorize } from '../middlewares/auth.middleware.js';


const router = express.Router();


// create company profile

router.post('/',protect,authorize('company'),createCompanyProfile);

// get own profile

router.get('/me',protect,authorize('company'),getMyCompanyProfile);

// update own profile

router.put('/me',protect,authorize('company'),updateCompanyProfile);


export default router;