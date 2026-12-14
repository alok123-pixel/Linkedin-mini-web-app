import http from 'node:http'
import express from 'express'
import './config/env.js'
import cors from 'cors'
import connectDB from './config/db.js'
import { initSocket } from './config/socket.js'
import { seedAdminFromEnv } from './utils/seedAdmin.js'
import { seedResumeTemplates } from './utils/seedResumeTemplates.js'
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
import notificationRoutes from './routes/notification.routes.js'
import searchRoutes from './routes/search.routes.js'
import adminRoutes from './routes/admin.routes.js'
const app = express();
const PORT = process.env.PORT || 3000;

await connectDB();
await seedAdminFromEnv();
await seedResumeTemplates();

app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());
const allowedOrigin = (
    process.env.ORIGIN || process.env.CLIENT_URL || "http://localhost:5173"
).replace(/\/$/, "");

app.use(cors({
    origin: allowedOrigin,
    credentials: true,
}));


app.get('/', (req,res)=>{
    res.send('server is ready');
})

app.use('/api/auth', authRoutes);
app.use('/api/candidates',candidateRoutes);
app.use('/api/companies',companyRoutes);
app.use('/api/posts', savedPostRoutes);
app.use('/api/posts',postRoutes);
app.use('/api/posts', likeRoutes);
app.use('/api/posts',commentRoutes)
app.use('/api/jobs', jobRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/network', networkRoutes);
app.use('/api/resumes', resumeRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/admin', adminRoutes);


const server = http.createServer(app);
initSocket(server);

server.listen(PORT,()=>{
    console.log(`app is running on ${PORT}`);
})