import express from 'express';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import {createClient} from 'redis';
import userRoutes from './routes/user.js';
dotenv.config();

const app = express();

connectDB();

export const connectredis=()=>{
    const redisUrl = process.env.REDIS_URL;
    try{
        if(!redisUrl){
            throw new Error("REDIS_URL not found");
        }
        const redisClient = createClient({
          url: redisUrl
        }); 
        redisClient.connect()
        console.log("Redis connected");
    }catch(err){
        console.error("Redis connection error:", err)
    }
}

connectredis();

// app.use("/api/v1/users", userRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, ()=>{
    console.log(`Server is running on port ${PORT}`);
})