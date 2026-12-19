const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');

// Ensure upload directories exist
const uploadDir = path.join(__dirname, '../../uploads/templates');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const enquiryUploadDir = path.join(__dirname, '../../uploads/enquiries');
if (!fs.existsSync(enquiryUploadDir)) {
  fs.mkdirSync(enquiryUploadDir, { recursive: true });
}

// Disk storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `template-${uuidv4()}${ext}`;
    cb(null, uniqueName);
  },
});

// File type filter
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new multer.MulterError(
        'LIMIT_UNEXPECTED_FILE',
        'Only JPEG, PNG, and WebP images are allowed.'
      ),
      false
    );
  }
};

// Multer instance — single file (existing, unchanged)
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB
    files: 1,
  },
});

// Multer instance — multiple files (max 10)
const uploadMultiple = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024, // 5MB per file
    files: 10,
  },
});

// ─── Enquiry reference file upload ────────────────────────────────────────────
// Stored in a separate /uploads/enquiries/ directory.
// Allows images AND common document types so customers can attach design refs.

const enquiryStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, enquiryUploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `enquiry-${uuidv4()}${ext}`;
    cb(null, uniqueName);
  },
});

const enquiryFileFilter = (req, file, cb) => {
  const allowedMimeTypes = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
    'application/pdf',
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new multer.MulterError(
        'LIMIT_UNEXPECTED_FILE',
        'Only JPEG, PNG, WebP images or PDF files are allowed.'
      ),
      false
    );
  }
};

// 5 MB limit for reference files
const uploadEnquiry = multer({
  storage: enquiryStorage,
  fileFilter: enquiryFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

module.exports = upload;
module.exports.uploadMultiple = uploadMultiple;
module.exports.uploadEnquiry = uploadEnquiry;
