import mongoose from 'mongoose';

const drinkSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, default: 'Coffee', trim: true },
    price: { type: Number, required: true, min: 0 }
  },
  { timestamps: true }
);

export default mongoose.model('Drink', drinkSchema);
