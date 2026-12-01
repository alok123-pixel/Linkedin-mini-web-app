import CandidateProfile from "../models/candidateprofile.model.js";


// create candidate profile

export const createCandidateProfile = async(req,res,next)=>{
        try{
             // only candidate can create candidate profiles
             if(req.user.role !== 'candidate'){
                 return res.status(403).json({
                    success:false,
                    message: "only candidates can create this profile"
                 })
             }

             // chcek whether profile already exists
             const existingProfile = await CandidateProfile.findOne({user: req.user._id});

             if(existingProfile){
                return res.status(409).json({success:false,message:'candidate profile already exists'})
             }

             // Accept only allowed profile fields

             const {headline,about,profileImage,location,skills,education,experience,socialLinks} = req.body;
             const profile = await CandidateProfile.create({
                user: req.user._id,
                headline,
                about,
                profileImage,
                location,
                skills,
                education,
                experience,
                socialLinks
             });


             return res.status(201).json({success:true, message: 'candidate profile created successfully',profile})
        }catch(err){
               if(err.code === 11000){
                   return res.status(409).json({success:false,message:"candidate profile already exists"});
               }
               next(err);
        }
}


// get my candidate profile
export const getMyCandidateProfile = async (req, res, next) => {
  try {
    if (req.user.role !== "candidate") {
      return res.status(403).json({
        success: false,
        message: "Only candidates can access this profile",
      });
    }

    const profile = await CandidateProfile.findOne({
      user: req.user._id,
    }).populate("user", "name email role");

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      profile,
    });

  } catch (error) {
    next(error);
  }
};


// UPDATE MY CANDIDATE PROFILE
export const updateCandidateProfile = async (req, res, next) => {
  try {
    if (req.user.role !== "candidate") {
      return res.status(403).json({
        success: false,
        message: "Only candidates can update this profile",
      });
    }

    const allowedFields = [
      "headline",
      "about",
      "profileImage",
      "location",
      "skills",
      "education",
      "experience",
      "socialLinks",
    ];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update",
      });
    }

    const profile = await CandidateProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: updates },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Candidate profile not found. Create it first.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Candidate profile updated successfully",
      profile,
    });

  } catch (error) {
    next(error);
  }
};



