const express = require('express');
const multer = require('multer');
const router = express.Router();
const { uploadImageToImgBB } = require('../controllers/imageUploadController');

const upload = multer(); 

router.post('/upload-image', upload.single('image'), uploadImageToImgBB);

module.exports = router;
