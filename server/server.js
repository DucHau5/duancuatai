// server.js
// Load environment variables FIRST before any other imports
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Get the directory of the current module
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env file from the server directory
const dotenvResult = dotenv.config({ path: join(__dirname, '.env') });
if (dotenvResult.error) {
  console.error('❌ Error loading .env file:', dotenvResult.error);
} else {
  console.log('✅ .env file loaded successfully');
  console.log('📋 Loaded environment variables:', Object.keys(dotenvResult.parsed || {}).join(', '));
}

import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

import authRoutes from './src/routes/auth.js';
import productRoutes from './src/routes/products.js';
import cartRoutes from './src/routes/cart.js';
import ordersRoutes from './src/routes/orders.js';
import paypalRoutes from './src/routes/paypal.js';
import chatbotRoute from './src/routes/chatbot.js';
import usersRoutes from './src/routes/users.js';
import { seedAdmin } from './src/config/seedAdmin.js';

const app = express();

app.use(express.json());
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:5174',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: true
}));

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/paypal', paypalRoutes);
app.use('/api/chatbot', chatbotRoute);
app.use('/api/users', usersRoutes);
console.log('✅ Users routes registered at /api/users');
app.get('/', (req, res) => res.send('Backend server is running 🚀'));
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

app.get('/.well-known/appspecific/com.chrome.devtools.json', (req, res) => res.status(204).end());

const PORT = process.env.PORT || 5000;
let MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/shopquanao';

const validMongoSchemes = ['mongodb://', 'mongodb+srv://'];
if (!validMongoSchemes.some(s => MONGO_URI.startsWith(s))) {
  console.warn(`Warning: Invalid MONGO_URI scheme ("${MONGO_URI}")`);
  MONGO_URI = 'mongodb://127.0.0.1:27017/shopquanao';
}

async function start() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB connected');

    await seedAdmin();
    console.log('✅ Admin seed completed');

    const server = app.listen(PORT, () => {
      console.log(`✅ Server running on http://localhost:${PORT}`);
    });

    // Handle server errors
    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use. Please stop the other process or change the port.`);
        console.error(`   You can find the process using: netstat -ano | findstr :${PORT}`);
        console.error(`   Then kill it using: taskkill /F /PID <PID>`);
      } else {
        console.error('❌ Server error:', err);
      }
      process.exit(1);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

start();
