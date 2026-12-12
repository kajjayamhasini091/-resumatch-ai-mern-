import mongoose from 'mongoose';

/**
 * Connect to MongoDB using MONGODB_URI from environment configuration.
 * Exits the process on initial connection failure so startup issues surface immediately.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is missing in server/.env');
  }

  const conn = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${conn.connection.host}`);
  return conn;
}
