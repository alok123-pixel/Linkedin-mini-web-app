import http from 'node:http'
import express from 'express'
import './config/env.js'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import { rateLimit } from 'express-rate-limit'
import mongoose from 'mongoose'
import connectDB from './config/db.js'
import { initSocket } from './config/socket.js'
import {
    errorHandler,
    healthCheckHandler,
    notFoundHandler,
} from './middlewares/errorHandler.middleware.js'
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
app.set("trust proxy", 1);
const PORT = process.env.PORT || 3000;

await connectDB();
await seedAdminFromEnv();
await seedResumeTemplates();

app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
}));
app.use(compression());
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

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many authentication attempts. Please try again in 15 minutes." },
});

const aiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many AI requests. Please wait a bit before trying again." },
});

app.get('/api/health', healthCheckHandler);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/admin/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', authLimiter);
app.use('/api/auth/reset-password', authLimiter);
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
app.use('/api/ai', aiLimiter, aiRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/admin', adminRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

const server = http.createServer(app);
const io = initSocket(server);

server.listen(PORT,()=>{
    console.log(`app is running on ${PORT}`);
});

let isShuttingDown = false;
async function shutdown(signal) {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`Received ${signal}, shutting down gracefully...`);

    const forceExitTimer = setTimeout(() => {
        console.error("Forced shutdown after timeout.");
        process.exit(1);
    }, 10000);
    forceExitTimer.unref();

    try {
        await new Promise((resolve) => io.close(() => resolve()));
        await new Promise((resolve) => server.close(() => resolve()));
        await mongoose.connection.close();
        clearTimeout(forceExitTimer);
        process.exit(0);
    } catch (error) {
        console.error("Error during shutdown:", error);
        process.exit(1);
    }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));