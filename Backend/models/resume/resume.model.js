import mongoose from 'mongoose';

const resumeSchema = new mongoose.Schema(
    {
        candidate:{
            type:mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required:true
        },
        title:{
            type:String,
            required:true,
            default: 'Untitled Resume'
        },
        template:{
            type:String,
            default: 'classic'
        },
        templateLayout:{
            type:String,
            enum: ['classic', 'modern', 'minimal-image', 'minimal'],
            default: 'classic'
        },
        accentColor:{
            type:String,
            default: '#3B82F6'
        },
        professional_summary:{
            type:String,
            default: ''
        },
        skills: [{type:String}],
        personal_info:{
            full_name: {
                type:String,
                default: ''
            },
            profession:{
                type:String,
                default: ''
            },
            email:{
                type:String,
                default: ''
            },
            phone:{
                type:String,
                default: ''
            },
            location:{
                type:String,
                default: ''
            },
            linkedin:{
                type:String,
                default: ''
            },
            website:{
                type:String,
                default:''
            },
            image:{
                type:String,
                default:''
            }
        },
        experience: [
            {
                company:{
                    type:String,
                },
                position:{
                    type:String,
                },
                start_date:{
                    type:String,
                },
                end_date:{
                    type:String,
                },
                description:{
                    type:String
                },
                is_current:{
                    type:Boolean
                }
            }
        ],

        project: [
            {
                name:{type:String},
                type:{type:String},
                description:{type:String},
                technologies:[{type:String}],
                link:{type:String}
            }
        ],

        education: [
            {
                institution:{
                    type:String
                },
                degree:{
                    type:String,
                },
                field:{
                    type:String
                },
                graduation_date:{
                    type:String
                },
                graduation_year:{
                    type:String
                },
                gpa:{
                    type:String
                }
            }
        ],
    },
    {timestamps:true})

resumeSchema.index({ candidate: 1, createdAt: -1 });
resumeSchema.index({ template: 1 });
resumeSchema.index({ createdAt: -1 });

    const Resume = mongoose.model('Resume', resumeSchema);
    export default Resume;