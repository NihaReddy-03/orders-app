// routes/orderRoutes.js
const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const Order = require("../models/Order");
const crypto = require("crypto");

router.post("/", async (req, res) => {
  try {

    const idempotencyKey = req.headers["idempotency-key"];

    if (!idempotencyKey) {
      return res.status(400).json({
        success: false,
        message: "Idempotency-Key header is required"
      });
    }

    const { product, quantity, price } = req.body;

    if (!product || !quantity || !price) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    const requestHash = crypto
      .createHash("sha256")
      .update(JSON.stringify(req.body))
      .digest("hex");

    const existingOrder = await Order.findOne({ idempotencyKey });

    if (existingOrder) {

      if (existingOrder.requestHash !== requestHash) {
        return res.status(400).json({
          success: false,
          message: "Idempotency key reused"
        });
      }

      // ⚠ IMPORTANT: return 201 again (because your test expects 201)
      return res.status(201).json({
        success: true,
        data: existingOrder
      });
    }

    const order = await Order.create({
      product,
      quantity,
      price,
      idempotencyKey,
      requestHash
    });

    res.status(201).json({
      success: true,
      data: order
    });

  } catch (error) {

    if (error.code === 11000) {
      const existingOrder = await Order.findOne({
        idempotencyKey: req.headers["idempotency-key"]
      });

      return res.status(201).json({
        success: true,
        data: existingOrder
      });
    }

    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

router.get("/", async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Order ID"
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    res.status(200).json({
      success: true,
      data: order
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

router.put("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Order ID"
      });
    }

    const updated = await Order.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    res.status(200).json({
      success: true,
      data: updated
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message
    });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Order ID"
      });
    }

    const deleted = await Order.findByIdAndDelete(req.params.id);

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Order deleted successfully"
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

module.exports = router;
