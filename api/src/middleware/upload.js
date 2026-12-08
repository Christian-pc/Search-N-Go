/**
 * Upload middleware: saves a product picture sent in a multipart form field named "image".
 * Files go into api/uploads and are served by index.js at /uploads/<file name>.
 */
const crypto = require('crypto');
const fs = require('fs');
const fsPromises = require('fs/promises');
const path = require('path');
const multer = require('multer');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

// Only these picture types are accepted. The saved file's extension comes from this list,
// not from the uploaded file's name, so it always matches the Product imageUrl rule.
const EXTENSION_BY_TYPE = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif'
};

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
    storage: multer.diskStorage({
        destination: UPLOAD_DIR,
        // A random name means two uploads called "photo.jpg" never overwrite each other
        filename: (req, file, cb) => cb(null, crypto.randomUUID() + EXTENSION_BY_TYPE[file.mimetype])
    }),
    limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
    fileFilter: (req, file, cb) => {
        if (EXTENSION_BY_TYPE[file.mimetype]) {
            return cb(null, true);
        }
        const error = new Error('Image must be a JPG, PNG, WEBP or GIF file');
        error.status = 400;
        cb(error);
    }
});

/**
 * Reads one optional picture from the "image" field into req.file.
 * Requests that are plain JSON pass straight through, so JSON clients keep working.
 * Upload problems become a 400 response in the same { errors } shape as validation errors.
 */
function uploadProductImage(req, res, next) {
    upload.single('image')(req, res, (error) => {
        if (!error) {
            return next();
        }

        let message = error.message;
        if (error.code === 'LIMIT_FILE_SIZE') {
            message = 'Image must be 2 MB or smaller';
        } else if (error.code === 'LIMIT_UNEXPECTED_FILE') {
            message = 'Send the picture in a form field named "image"';
        }

        if (error instanceof multer.MulterError || error.status === 400) {
            return res.status(400).json({ errors: [message] });
        }
        next(error);
    });
}

/** The imageUrl to store for an uploaded file, or null when no file was sent. */
function uploadedImagePath(file) {
    return file ? `/uploads/${file.filename}` : null;
}

/**
 * Deletes a picture that was uploaded to this server. Outside links (such as the
 * placehold.co links from the seed script) are left alone. A missing file is ignored.
 */
async function deleteUploadedImage(imageUrl) {
    if (typeof imageUrl !== 'string' || !imageUrl.startsWith('/uploads/')) {
        return;
    }
    // basename() keeps the delete inside the uploads folder
    await fsPromises.unlink(path.join(UPLOAD_DIR, path.basename(imageUrl))).catch(() => {});
}

module.exports = { UPLOAD_DIR, uploadProductImage, uploadedImagePath, deleteUploadedImage };