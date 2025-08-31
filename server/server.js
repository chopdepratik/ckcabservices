import express from 'express';
import cors from 'cors';
import { router } from './router/all.route.js';
import mongoose from 'mongoose';
 
 
const app = express();
app.use(cors({
  origin: '*', // TEMP for testing globally
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));


app.use(express.json());
app.use('/api/v1/ckcabservices',router)

mongoose.connect(
  'mongodb+srv://ckcabservices:%23Ckcabservices%23123@ckcabservices.r0qkddy.mongodb.net/?retryWrites=true&w=majority&appName=ckcabservices'
)
.then(() => {
  console.log('✅ Connected to DB');
  app.listen(5000, () => console.log('🚗 Server running on port 5000'));
})
.catch(err => console.error('❌ DB connection error:', err));

