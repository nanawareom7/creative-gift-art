const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  createEnquiry,
  getEnquiries,
  getEnquiryById,
  updateEnquiryStatus,
  deleteEnquiry,
} = require('../controllers/enquiryController');
const { protect } = require('../middleware/authMiddleware');
const { uploadEnquiry } = require('../middleware/uploadMiddleware');

// ─── Validation ────────────────────────────────────────────────────────────────
const enquiryValidation = [
  body('productId')
    .notEmpty().withMessage('Product ID is required')
    .isMongoId().withMessage('Invalid product ID'),

  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ max: 150 }).withMessage('Name cannot exceed 150 characters'),

  body('phone')
    .trim()
    .notEmpty().withMessage('WhatsApp / phone number is required')
    .matches(/^[+\d][\d\s\-().]{6,18}$/)
    .withMessage('Please enter a valid phone number'),

  body('quantity')
    .notEmpty().withMessage('Quantity is required')
    .isInt({ min: 1 }).withMessage('Quantity must be a positive whole number'),

  body('eventDate')
    .notEmpty().withMessage('Event / wedding date is required')
    .isISO8601().withMessage('Please provide a valid date'),

  body('email')
    .optional({ checkFalsy: true })
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),

  body('customizationRequirements')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Customization notes cannot exceed 2000 characters'),

  body('deliveryLocation')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Delivery location cannot exceed 200 characters'),
];

// ─── Routes ────────────────────────────────────────────────────────────────────

// Public — submit a bulk quote enquiry (optional file upload)
router.post('/', uploadEnquiry.single('referenceFile'), enquiryValidation, createEnquiry);

// Admin — list all enquiries
router.get('/', protect, getEnquiries);

// Admin — get single enquiry
router.get('/:id', protect, getEnquiryById);

// Admin — update status
router.patch('/:id/status', protect, updateEnquiryStatus);

// Admin — delete enquiry
router.delete('/:id', protect, deleteEnquiry);

module.exports = router;
