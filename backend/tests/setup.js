import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/db.js';

export const setupTestDB = () => {
  beforeAll(async () => {
    const testUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/devconnect_test';
    if (mongoose.connection.readyState === 0) {
      await connectDB(testUri);
    }
  });

  afterAll(async () => {
    // Only disconnect if connected
    if (mongoose.connection.readyState !== 0) {
      await disconnectDB();
    }
  });
};
