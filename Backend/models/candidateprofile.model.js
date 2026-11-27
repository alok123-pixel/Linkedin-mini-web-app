import mongoose from 'mongoose';

const candidateProfileSchema = new mongoose.Schema(
    {
       user:{
            type:mongoose.Schema.Types.ObjectId,
             ref:'User',
             required:true,
             unique:true,
             required:true,
             unique:true
       },
       headline:{
            type:String,
            trim:true,
            maxlength:200
       },
       about:{
            type:String,
             trim:true,
             maxlength:2000
       },
       profileImage:{
            type:String,
            default: ""
       },
       location:{
           type:String,
           trim:true,
       },
       skills: [ {
           type:String,
       }],

       education: [
          {
             institution:{
                type: String
             },
             degree:{
                type:String
             },
             fieldOfStudy:{
                type:String
             },
             startDate:{
                type:Date
             },
             endDate:{
                type:Date
             },
             description:{
                 type:String
             }
          }
       ],

       experience: [
            {
                companyName:{
                    type:String,
                },
                position:{
                    type:String,
                },
                employementType:{
                    type:String,
                },
                startDate:{
                    type:Date,
                },
                endDate:{
                    type:Date,
                },
                currentlyWorking:{
                    type:Boolean,
                    default:false
                },
                description:{
                    type:String
                }
            }
       ],
       socialLinks:{
           linkedin:String,
           github:String,
           portfolio:String,
       }
},{timestamps:true})

const CandidateProfile = mongoose.model('CandidateProfile', candidateProfileSchema);
export default CandidateProfile;