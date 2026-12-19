const path = require('path');
const fs = require('fs');
const { validationResult } = require('express-validator');
const Enquiry = require('../models/Enquiry');
const Template = require('../models/Template');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// ─── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Safe delete of an uploaded reference file from disk.
 * Does nothing if the path is empty or the file doesn't exist.
 */
const deleteReferenceFile = (filePath) => {
  if (!filePath) return;
  try {
    const abs = path.join(__dirname, '../../', filePath);
    if (fs.existsSync(abs)) fs.unlinkSync(abs);
  } catch (_) {
    // Non-fatal — file may already be removed
  }
};

// ─── Public ────────────────────────────────────────────────────────────────────

/**
 * @desc    Submit a bulk quote enquiry
 * @route   POST /api/enquiries
 * @access  Public
 */
const createEnquiry = async (req, res, next) => {
  try {
    // 1. Express-validator errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // If a file was already saved to disk, clean it up
      if (req.file) deleteReferenceFile(`/uploads/enquiries/${req.file.filename}`);
      return sendError(res, 400, 'Validation failed', errors.array());
    }

    const {
      productId,
      name,
      phone,
      quantity,
      eventDate,
      email,
      customizationRequirements,
      deliveryLocation,
    } = req.body;

    // 2. Validate and fetch the product from DB — never trust frontend productName
    const template = await Template.findOne({ _id: productId, isActive: true })
      .select('title _id')
      .lean();

    if (!template) {
      if (req.file) deleteReferenceFile(`/uploads/enquiries/${req.file.filename}`);
      return sendError(res, 404, 'Product not found. Please try again or contact us via WhatsApp.');
    }

    // 3. Build referenceFile path if a file was uploaded
    const referenceFile = req.file
      ? `/uploads/enquiries/${req.file.filename}`
      : '';

    // 4. Save enquiry
    const enquiry = await Enquiry.create({
      productId: template._id,
      productName: template.title,   // always from DB, never from request body
      name: name.trim(),
      phone: phone.trim(),
      quantity: parseInt(quantity, 10),
      eventDate: new Date(eventDate),
      email: email ? email.trim().toLowerCase() : '',
      customizationRequirements: customizationRequirements
        ? customizationRequirements.trim()
        : '',
      deliveryLocation: deliveryLocation ? deliveryLocation.trim() : '',
      referenceFile,
      status: 'New',
    });

    return sendSuccess(res, 201, 'Enquiry submitted successfully', {
      enquiry: {
        id: enquiry._id,
        productName: enquiry.productName,
        name: enquiry.name,
        status: enquiry.status,
        createdAt: enquiry.createdAt,
      },
    });
  } catch (error) {
    // Clean up file on any unexpected error
    if (req.file) deleteReferenceFile(`/uploads/enquiries/${req.file.filename}`);
    next(error);
  }
};

// ─── Admin ─────────────────────────────────────────────────────────────────────

/**
 * @desc    Get all enquiries with pagination and filtering
 * @route   GET /api/enquiries
 * @access  Private (Admin)
 */
const getEnquiries = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      productId,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (status && ['New', 'In Progress', 'Quoted', 'Confirmed', 'Closed'].includes(status)) {
      filter.status = status;
    }
    if (productId && /^[0-9a-fA-F]{24}$/.test(productId)) {
      filter.productId = productId;
    }

    const [enquiries, total] = await Promise.all([
      Enquiry.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('productId', 'title slug')
        .lean(),
      Enquiry.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Enquiries retrieved successfully', {
      enquiries,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
        hasNextPage: pageNum < Math.ceil(total / limitNum),
        hasPrevPage: pageNum > 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single enquiry by ID
 * @route   GET /api/enquiries/:id
 * @access  Private (Admin)
 */
const getEnquiryById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return sendError(res, 400, 'Invalid enquiry ID');
    }

    const enquiry = await Enquiry.findById(id)
      .populate('productId', 'title slug thumbnail')
      .lean();

    if (!enquiry) {
      return sendError(res, 404, 'Enquiry not found');
    }

    return sendSuccess(res, 200, 'Enquiry retrieved successfully', { enquiry });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update enquiry status
 * @route   PATCH /api/enquiries/:id/status
 * @access  Private (Admin)
 */
const updateEnquiryStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return sendError(res, 400, 'Invalid enquiry ID');
    }

    const allowedStatuses = ['New', 'In Progress', 'Quoted', 'Confirmed', 'Closed'];
    if (!status || !allowedStatuses.includes(status)) {
      return sendError(res, 400, `Status must be one of: ${allowedStatuses.join(', ')}`);
    }

    const enquiry = await Enquiry.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true }
    );

    if (!enquiry) {
      return sendError(res, 404, 'Enquiry not found');
    }

    return sendSuccess(res, 200, 'Status updated successfully', {
      enquiry: { id: enquiry._id, status: enquiry.status, updatedAt: enquiry.updatedAt },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an enquiry
 * @route   DELETE /api/enquiries/:id
 * @access  Private (Admin)
 */
const deleteEnquiry = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!/^[0-9a-fA-F]{24}$/.test(id)) {
      return sendError(res, 400, 'Invalid enquiry ID');
    }

    const enquiry = await Enquiry.findByIdAndDelete(id);

    if (!enquiry) {
      return sendError(res, 404, 'Enquiry not found');
    }

    // Clean up reference file from disk if present
    if (enquiry.referenceFile) {
      deleteReferenceFile(enquiry.referenceFile);
    }

    return sendSuccess(res, 200, 'Enquiry deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createEnquiry,
  getEnquiries,
  getEnquiryById,
  updateEnquiryStatus,
  deleteEnquiry,
};
