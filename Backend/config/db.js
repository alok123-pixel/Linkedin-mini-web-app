import mongoose from "mongoose";

const connectDB = async () => {
    const mongodbURI = process.env.MONGO_URL;
    const projectName = "LinkedIn-mini-web-app";

    if (!mongodbURI) {
        throw new Error(`MongoDB URI is not defined in the environment variables for project: ${projectName}`);
    }

    mongoose.connection.once('connected', () => {
        console.log('Database connected successfully');
    });

    await mongoose.connect(mongodbURI, { dbName: projectName });
};

export default connectDB;