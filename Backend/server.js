import express from 'express'
import './config/env.js'
import cors from 'cors'
import connectDB from './config/db.js'
import authRoutes from './routes/auth.routes.js'
import cookieParser from "cookie-parser";
import candidateRoutes from './routes/candidate.routes.js'
import companyRoutes from './routes/company.routes.js';
import postRoutes from './routes/post.routes.js'
import likeRoutes from './routes/like.routes.js'
import commentRoutes from './routes/comment.routes.js'
import jobRoutes from './routes/job.routes.js'
import applicationRoutes from './routes/application.routes.js'
import savedPostRoutes from './routes/savedPost.routes.js'
import networkRoutes from './routes/network.routes.js'
import resumeRoutes from './routes/resume.routes.js'
import uploadRoutes from './routes/upload.routes.js'
import aiRoutes from './routes/ai.routes.js'
const app = express();
const PORT = process.env.PORT || 3000;

await connectDB();

app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());
app.use(cors({
    origin: 'http://localhost:5173',
    credentials: true,
}));


app.get('/', (req,res)=>{
    res.send('server is ready');
})

app.use('/api/auth', authRoutes);
app.use('/api/candidates',candidateRoutes);
app.use('/api/companies',companyRoutes);
app.use('/api/posts',postRoutes);
app.use('/api/posts', savedPostRoutes);
app.use('/api/posts', likeRoutes);
app.use('/api/posts',commentRoutes)
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/network', networkRoutes);
app.use('/api/resumes', resumeRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/ai', aiRoutes);


app.listen(PORT,()=>{
    console.log(`app is running on ${PORT}`);
})