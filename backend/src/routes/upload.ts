import express from 'express';
import { query } from '../models/database';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { protect } from '../middleware/auth';
import { z } from 'zod';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (_, file, cb) => {
    const uploadDir = 'uploads';
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    // Create subdirectories for different file types
    const subDir = file.fieldname === 'video' ? 'videos' : 'thumbnails';
    const fullPath = path.join(uploadDir, subDir);
    
    if (!fs.existsSync(fullPath)) {
      fs.mkdirSync(fullPath, { recursive: true });
    }
    
    cb(null, fullPath);
  },
  filename: (_, file, cb) => {
    // Generate unique filename
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// File filter
const fileFilter = (_: any, file: any, cb: any) => {
  // Allow video files
  if (file.fieldname === 'video') {
    const allowedVideoTypes = ['video/mp4', 'video/mov', 'video/avi', 'video/quicktime'];
    if (allowedVideoTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid video file type. Only MP4, MOV, AVI, and QuickTime are allowed.'), false);
    }
  }
  // Allow image files for thumbnails
  else if (file.fieldname === 'thumbnail') {
    const allowedImageTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowedImageTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid image file type. Only JPEG, PNG, and WebP are allowed.'), false);
    }
  }
  else {
    cb(new Error('Invalid field name'), false);
  }
};

// Configure multer
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '100000000'), // 100MB default
  }
});

// Validation schemas
const uploadVideoSchema = z.object({
  description: z.string().optional(),
});

const uploadThumbnailSchema = z.object({
  postId: z.string().uuid('Invalid post ID'),
});

/**
 * @swagger
 * /upload/video:
 *   post:
 *     summary: Upload video
 *     description: Upload a video file for a trading post (requires authentication)
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               video:
 *                 type: string
 *                 format: binary
 *                 description: Video file (MP4, MOV, AVI, QuickTime)
 *               description:
 *                 type: string
 *                 description: Optional description for the video
 *     responses:
 *       200:
 *         description: Video uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Video uploaded successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     videoUrl:
 *                       type: string
 *                       description: URL of the uploaded video
 *                       example: "/uploads/videos/123e4567-e89b-12d3-a456-426614174000.mp4"
 *                     filename:
 *                       type: string
 *                       description: Generated filename
 *                       example: "123e4567-e89b-12d3-a456-426614174000.mp4"
 *       400:
 *         description: No video file provided or invalid file type
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       413:
 *         description: File too large
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.post('/video', protect, upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No video file provided'
      });
    }

    const { description } = uploadVideoSchema.parse(req.body);
    
    // Generate video URL
    const videoUrl = `/uploads/videos/${req.file.filename}`;
    
    // In production, you might want to:
    // 1. Process the video (compress, generate thumbnails)
    // 2. Upload to cloud storage (AWS S3, Cloudinary, etc.)
    // 3. Generate multiple quality versions
    // 4. Extract metadata (duration, resolution, etc.)

    return res.json({
      success: true,
      message: 'Video uploaded successfully',
      data: {
        videoUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
        description
      }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }

    console.error('Upload video error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /upload/thumbnail:
 *   post:
 *     summary: Upload thumbnail
 *     description: Upload a thumbnail image for a post (requires authentication)
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - postId
 *             properties:
 *               thumbnail:
 *                 type: string
 *                 format: binary
 *                 description: Thumbnail image (JPEG, PNG, WebP)
 *               postId:
 *                 type: string
 *                 format: uuid
 *                 description: ID of the post to attach thumbnail to
 *     responses:
 *       200:
 *         description: Thumbnail uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Thumbnail uploaded successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     thumbnailUrl:
 *                       type: string
 *                       description: URL of the uploaded thumbnail
 *                       example: "/uploads/thumbnails/123e4567-e89b-12d3-a456-426614174000.jpg"
 *                     filename:
 *                       type: string
 *                       description: Generated filename
 *                       example: "123e4567-e89b-12d3-a456-426614174000.jpg"
 *       400:
 *         description: No thumbnail file provided, invalid file type, or invalid post ID
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: Post not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       413:
 *         description: File too large
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.post('/thumbnail', protect, upload.single('thumbnail'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No thumbnail file provided'
      });
    }

    const { postId } = uploadThumbnailSchema.parse(req.body);
    const userId = req.user?.id;

    // Verify post belongs to user
    const postResult = await query(
      'SELECT id FROM trading_posts WHERE id = $1 AND user_id = $2',
      [postId, userId]
    );

    if (postResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Post not found or access denied'
      });
    }

    // Generate thumbnail URL
    const thumbnailUrl = `/uploads/thumbnails/${req.file.filename}`;

    // Update post with thumbnail
    await query(
      'UPDATE trading_posts SET thumbnail = $1 WHERE id = $2',
      [thumbnailUrl, postId]
    );

    return res.json({
      success: true,
      message: 'Thumbnail uploaded successfully',
      data: {
        thumbnailUrl,
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype
      }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }

    console.error('Upload thumbnail error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /upload/post:
 *   post:
 *     summary: Upload multiple files for post
 *     description: Upload both video and thumbnail files for a trading post
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               video:
 *                 type: string
 *                 format: binary
 *                 description: Video file (MP4, MOV, AVI, QuickTime)
 *               thumbnail:
 *                 type: string
 *                 format: binary
 *                 description: Thumbnail image (JPEG, PNG, WebP)
 *     responses:
 *       200:
 *         description: Files uploaded successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Files uploaded successfully"
 *                 data:
 *                   type: object
 *                   properties:
 *                     video:
 *                       type: object
 *                       properties:
 *                         url:
 *                           type: string
 *                           description: Video URL
 *                         filename:
 *                           type: string
 *                           description: Generated filename
 *                         originalName:
 *                           type: string
 *                           description: Original filename
 *                         size:
 *                           type: integer
 *                           description: File size in bytes
 *                         mimetype:
 *                           type: string
 *                           description: File MIME type
 *                     thumbnail:
 *                       type: object
 *                       properties:
 *                         url:
 *                           type: string
 *                           description: Thumbnail URL
 *                         filename:
 *                           type: string
 *                           description: Generated filename
 *                         originalName:
 *                           type: string
 *                           description: Original filename
 *                         size:
 *                           type: integer
 *                           description: File size in bytes
 *                         mimetype:
 *                           type: string
 *                           description: File MIME type
 *       400:
 *         description: No files provided
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       413:
 *         description: File too large
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.post('/post', protect, upload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 }
]), async (req, res) => {
  try {
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    
    if (!files.video && !files.thumbnail) {
      return res.status(400).json({
        success: false,
        error: 'No files provided'
      });
    }

    const uploadedFiles: any = {};

    if (files.video) {
      const videoFile = files.video[0];
      uploadedFiles.video = {
        url: `/uploads/videos/${videoFile?.filename}`,
        filename: videoFile?.filename,
        originalName: videoFile?.originalname,
        size: videoFile?.size,
        mimetype: videoFile?.mimetype
      };
    }

    if (files.thumbnail) {
      const thumbnailFile = files.thumbnail[0];
      uploadedFiles.thumbnail = {
        url: `/uploads/thumbnails/${thumbnailFile?.filename}`,
        filename: thumbnailFile?.filename,
        originalName: thumbnailFile?.originalname,
        size: thumbnailFile?.size,
        mimetype: thumbnailFile?.mimetype
      };
    }

    return res.json({
      success: true,
      message: 'Files uploaded successfully',
      data: uploadedFiles
    });

  } catch (error) {
    console.error('Upload files error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /upload/{filename}:
 *   delete:
 *     summary: Delete uploaded file
 *     description: Delete an uploaded file by filename
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: filename
 *         required: true
 *         schema:
 *           type: string
 *         description: Filename to delete
 *         example: "123e4567-e89b-12d3-a456-426614174000.mp4"
 *     responses:
 *       200:
 *         description: File deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "File deleted successfully"
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: File not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.delete('/:filename', protect, async (req, res) => {
  try {
    const { filename } = req.params;
    
    // Determine file type and path
    const uploadDir = process.env.UPLOAD_PATH || 'uploads';
    let filePath = '';

    // Check if it's a video or thumbnail
    if (filename?.includes('video')) {
      filePath = path.join(uploadDir, 'videos', filename);
    } else {
      filePath = path.join(uploadDir, 'thumbnails', filename!);
    }

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        error: 'File not found'
      });
    }

    // Delete file
    fs.unlinkSync(filePath);

    return res.json({
      success: true,
      message: 'File deleted successfully'
    });

  } catch (error) {
    console.error('Delete file error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * @swagger
 * /upload/status/{filename}:
 *   get:
 *     summary: Get upload status
 *     description: Get the status and details of an uploaded file
 *     tags: [Upload]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: filename
 *         required: true
 *         schema:
 *           type: string
 *         description: Filename to check status
 *         example: "123e4567-e89b-12d3-a456-426614174000.mp4"
 *     responses:
 *       200:
 *         description: Upload status retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: object
 *                   properties:
 *                     filename:
 *                       type: string
 *                       description: Filename
 *                     size:
 *                       type: integer
 *                       description: File size in bytes
 *                     uploaded:
 *                       type: boolean
 *                       description: Whether file is uploaded
 *                     url:
 *                       type: string
 *                       description: File URL
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       404:
 *         description: File not found
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             $ref: '#/components/schemas/Error'
 */
router.get('/status/:filename', protect, async (req, res) => {
  try {
    const { filename } = req.params;
    const uploadDir = process.env.UPLOAD_PATH || 'uploads';
    
    // Check if file exists
    const videoPath = path.join(uploadDir, 'videos', filename!);
    const thumbnailPath = path.join(uploadDir, 'thumbnails', filename!);
    
    let filePath = '';
    if (fs.existsSync(videoPath)) {
      filePath = videoPath;
    } else if (fs.existsSync(thumbnailPath)) {
      filePath = thumbnailPath;
    }

    if (!filePath) {
      return res.status(404).json({
        success: false,
        error: 'File not found'
      });
    }

    const stats = fs.statSync(filePath);
    const fileSize = stats.size;

    return res.json({
      success: true,
      data: {
        filename,
        size: fileSize,
        uploaded: true,
        url: filePath.replace(uploadDir, '')
      }
    });

  } catch (error) {
    console.error('Get upload status error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

export default router;
