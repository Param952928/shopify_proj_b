import mongoose from 'mongoose';

const PriceEntrySchema = new mongoose.Schema(
  {
    price: { type: Number, required: true },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const PriceHistorySchema = new mongoose.Schema(
  {
    productId: { type: String, required: true, index: true },
    variantId: { type: String, required: true },
    history: { type: [PriceEntrySchema], default: [] },
  },
  { timestamps: true }
);

PriceHistorySchema.index({ productId: 1, variantId: 1 }, { unique: true });

export const PriceHistory = mongoose.model('PriceHistory', PriceHistorySchema);
