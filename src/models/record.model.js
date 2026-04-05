const mongoose = require("mongoose");
const { RECORD_TYPES, CATEGORIES } = require("../config/config");

const recordSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [2, "Title too short"],
      maxlength: [150, "Title too long"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [0.01, "Amount must be greater than 0"],
      set: (v) => Math.round(v * 100) / 100,
    },
    type: {
      type: String,
      required: [true, "Type is required"],
      enum: {
        values: Object.values(RECORD_TYPES),
        message: "Type must be income or expense",
      },
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: {
        values: CATEGORIES,
        message: "Invalid category",
      },
    },
    date: {
      type: Date,
      required: [true, "Date is required"],
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes too long"],
      default: "",
    },
    currency: {
      type: String,
      default: "USD",
      uppercase: true,
      trim: true,
      maxlength: 3,
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 10,
        message: "Max 10 tags allowed",
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    lastModifiedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    // soft delete fields
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// indexes based on how we query/aggregate
recordSchema.index({ type: 1, date: -1 });
recordSchema.index({ category: 1, date: -1 });
recordSchema.index({ createdBy: 1, date: -1 });
recordSchema.index({ isDeleted: 1 });
recordSchema.index({ date: -1 });
recordSchema.index(
  { title: "text", notes: "text", tags: "text" },
  { weights: { title: 3, tags: 2, notes: 1 } }
);

// auto-exclude soft-deleted unless explicitly queried
recordSchema.pre(/^find/, function (next) {
  if (this.getFilter().isDeleted === undefined) {
    this.where({ isDeleted: false });
  }
  next();
});

recordSchema.methods.softDelete = async function (userId) {
  this.isDeleted = true;
  this.deletedAt = new Date();
  this.deletedBy = userId;
  return this.save();
};

module.exports = mongoose.model("FinancialRecord", recordSchema);
