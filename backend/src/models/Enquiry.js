const mongoose = require('mongoose');

const enquirySchema = new mongoose.Schema(
  {
    // ─── Product Reference ─────────────────────────────────────────────────────
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Template',
      required: [true, 'Product ID is required'],
    },
    productName: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },

    // ─── Customer Info ─────────────────────────────────────────────────────────
    name: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      maxlength: [150, 'Name cannot exceed 150 characters'],
    },
    phone: {
      type: String,
      required: [true, 'Phone / WhatsApp number is required'],
      trim: true,
      maxlength: [20, 'Phone number cannot exceed 20 characters'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },

    // ─── Order Details ─────────────────────────────────────────────────────────
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    eventDate: {
      type: Date,
      required: [true, 'Event / Wedding date is required'],
    },
    customizationRequirements: {
      type: String,
      trim: true,
      maxlength: [2000, 'Customization requirements cannot exceed 2000 characters'],
      default: '',
    },
    deliveryLocation: {
      type: String,
      trim: true,
      maxlength: [200, 'Delivery location cannot exceed 200 characters'],
      default: '',
    },

    // ─── Reference File ────────────────────────────────────────────────────────
    referenceFile: {
      type: String,  // relative path e.g. /uploads/enquiries/file-uuid.jpg
      default: '',
    },

    // ─── Lead Management ───────────────────────────────────────────────────────
    status: {
      type: String,
      enum: ['New', 'In Progress', 'Quoted', 'Confirmed', 'Closed'],
      default: 'New',
    },
  },
  {
    timestamps: true,   // createdAt, updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// ─── Indexes ───────────────────────────────────────────────────────────────────
enquirySchema.index({ productId: 1 });
enquirySchema.index({ status: 1 });
enquirySchema.index({ createdAt: -1 });
enquirySchema.index({ phone: 1 });

module.exports = mongoose.model('Enquiry', enquirySchema);
