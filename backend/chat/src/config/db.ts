import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const connectDB = async()=>{
    const url = process.env.MONGO_URI;
    try{
       if(!url){
          throw new Error("MONGO_DB_URL not found");
       }
       await mongoose.connect(url ,{
          dbName: "ChatAppmicroservice",
       })
       console.log("Connected to Mongodb");
    }catch(err){
        console.error("Failed to connect to Mongodb",err);
        process.exit(1);
    }
};

export default connectDB;