import mongoose from 'mongoose';

const exchangeCodeSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now, expires: 60 }, // one-time code, auto-deleted in 60 seconds
});

export default mongoose.model('ExchangeCode', exchangeCodeSchema);