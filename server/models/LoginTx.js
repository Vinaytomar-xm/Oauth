import mongoose from 'mongoose';

const loginTxSchema = new mongoose.Schema({
  state: { type: String, required: true, unique: true },
  nonce: { type: String, required: true },
  verifier: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 300 }, // 5 minute baad auto delete
});

export default mongoose.model('LoginTx', loginTxSchema);