const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
{
  product: {
    type: String,
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },

  idempotencyKey: {
    type: String,
    required: true,
    unique: true
  },
  requestHash: {
    type: String,
    required: true
  }

},
{ timestamps: true }
);

orderSchema.index({ idempotencyKey: 1 }, { unique: true });

module.exports = mongoose.model("Order", orderSchema);