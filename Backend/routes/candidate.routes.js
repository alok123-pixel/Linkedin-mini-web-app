import express from 'express'
import { createCandidateProfile,getMyCandidateProfile,updateCandidateProfile } from '../controllers/candidate.controller.js'
import { protect,authorize } from '../middlewares/auth.middleware.js'


const router  = express.Router();


// create candidate profile

router.post('/',protect,authorize('candidate'),createCandidateProfile);

// get own profile

router.get('/me',protect,authorize('candidate'),getMyCandidateProfile);

// update my own profile

router.put('/me',protect,authorize('candidate'),updateCandidateProfile);


export default router;