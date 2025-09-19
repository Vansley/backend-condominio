import { pool } from '../database/connection.js';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, path.join(__dirname, '../../uploads/news'));
    },
    filename: (_req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});
export const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (_req, file, cb) => {
        const allowedTypes = /jpeg|jpg|png|gif/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedTypes.test(file.mimetype);
        if (mimetype && extname) {
            return cb(null, true);
        }
        else {
            cb(new Error('Only image files are allowed'));
        }
    }
});
export const getNews = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const search = req.query.search;
        let query = 'SELECT * FROM news';
        let countQuery = 'SELECT COUNT(*) as total FROM news';
        const params = [];
        if (search) {
            query += ' WHERE title LIKE ? OR content LIKE ?';
            countQuery += ' WHERE title LIKE ? OR content LIKE ?';
            params.push(`%${search}%`, `%${search}%`);
        }
        // 🔑 interpolando LIMIT e OFFSET diretamente
        query += ` ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`;
        const [rows] = await pool.execute(query, params);
        const [countRows] = await pool.execute(countQuery, search ? [`%${search}%`, `%${search}%`] : []);
        const total = countRows[0].total;
        const totalPages = Math.ceil(total / limit);
        res.json({
            success: true,
            data: {
                data: rows,
                pagination: { page, limit, total, totalPages }
            }
        });
    }
    catch (error) {
        console.error('Get news error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};
export const getNewsById = async (req, res) => {
    try {
        const { id } = req.params;
        const [rows] = await pool.execute('SELECT * FROM news WHERE id = ?', [id]);
        const news = rows[0];
        if (!news) {
            return res.status(404).json({
                success: false,
                message: 'News not found'
            });
        }
        res.json({
            success: true,
            data: news
        });
    }
    catch (error) {
        console.error('Get news by id error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};
export const createNews = async (req, res) => {
    try {
        const { title, content } = req.body;
        const image = req.file ? `/uploads/news/${req.file.filename}` : null;
        if (!title || !content) {
            return res.status(400).json({
                success: false,
                message: 'Title and content are required'
            });
        }
        const [result] = await pool.execute('INSERT INTO news (title, content, image) VALUES (?, ?, ?)', [title, content, image]);
        const insertResult = result;
        const newsId = insertResult.insertId;
        // Get the created news
        const [createdRows] = await pool.execute('SELECT * FROM news WHERE id = ?', [newsId]);
        const news = createdRows[0];
        res.status(201).json({
            success: true,
            data: news
        });
    }
    catch (error) {
        console.error('Create news error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};
export const updateNews = async (req, res) => {
    try {
        const { id } = req.params;
        const { title, content } = req.body;
        const image = req.file ? `/uploads/news/${req.file.filename}` : undefined;
        const updateData = {};
        if (title)
            updateData.title = title;
        if (content)
            updateData.content = content;
        if (image)
            updateData.image = image;
        const fields = Object.keys(updateData);
        const values = Object.values(updateData);
        if (fields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No fields to update'
            });
        }
        const setClause = fields.map(field => `${field} = ?`).join(', ');
        await pool.execute(`UPDATE news SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [...values, id]);
        // Get updated news
        const [rows] = await pool.execute('SELECT * FROM news WHERE id = ?', [id]);
        const news = rows[0];
        if (!news) {
            return res.status(404).json({
                success: false,
                message: 'News not found'
            });
        }
        res.json({
            success: true,
            data: news
        });
    }
    catch (error) {
        console.error('Update news error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};
export const deleteNews = async (req, res) => {
    try {
        const { id } = req.params;
        const [result] = await pool.execute('DELETE FROM news WHERE id = ?', [id]);
        const deleteResult = result;
        if (deleteResult.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'News not found'
            });
        }
        res.json({
            success: true,
            message: 'News deleted successfully'
        });
    }
    catch (error) {
        console.error('Delete news error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};
