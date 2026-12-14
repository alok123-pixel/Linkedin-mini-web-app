import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
    {
        name:{
            type:String,
            required:true,
        },
        email:{
            type:String,
            required:true,
            unique:true
        },
        password:{
            type:String,
            required:true
        },
        refreshTokenHash:{
            type:String,
            select:false
        },
        resetPasswordTokenHash:{
            type:String,
            select:false
        },
        resetPasswordExpires:{
            type:Date,
            select:false
        },
        role:{
            type:String,
            enum:['candidate','company','admin']
        },
        status:{
            type:String,
            enum:['active','restricted'],
            default: 'active'
        },
        isVerified:{
            type:Boolean,
            default:false,
            index:true
        },
        verifiedAt:{
            type:Date,
            default:null
        },
        verifiedBy:{
            type:mongoose.Schema.Types.ObjectId,
            ref:'User',
            default:null
        }
    },{timestamps:true});

userSchema.index({ role: 1, status: 1, isVerified: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ status: 1, createdAt: -1 });

const User = mongoose.model('User', userSchema);
export default User;