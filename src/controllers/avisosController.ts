// src/controllers/avisosController.ts
import { Request, Response } from 'express';
import { pool } from '../database/connection.js';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure multer for file uploads (se quiser permitir imagens nos avisos)
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.join(__dirname, '../../uploads/avisos'));
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) return cb(null, true);
    cb(new Error('Only image files are allowed'));
  }
});

export const getAvisos = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;
    const search = req.query.search as string | undefined;

    let query = 'SELECT * FROM avisos';
    let countQuery = 'SELECT COUNT(*) as total FROM avisos';
    const params: any[] = [];

    if (search) {
      query += ' WHERE title LIKE ? OR description LIKE ? OR location LIKE ?';
      countQuery += ' WHERE title LIKE ? OR description LIKE ? OR location LIKE ?';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY date ASC LIMIT ${limit} OFFSET ${offset}`;

    const [rows] = await pool.execute(query, params);
    const [countRows] = await pool.execute(countQuery, search ? params : []);

    const total = (countRows as any[])[0].total;
    const totalPages = Math.ceil(total / limit);

    res.json({
      success: true,
      data: {
        data: rows,
        pagination: { page, limit, total, totalPages }
      }
    });

  } catch (error) {
    console.error('Get avisos error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const getAvisoById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute('SELECT * FROM avisos WHERE id = ?', [id]);
    const aviso = (rows as any[])[0];

    if (!aviso) return res.status(404).json({ success: false, message: 'Aviso not found' });

    res.json({ success: true, data: aviso });

  } catch (error) {
    console.error('Get aviso by id error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const createAviso = async (req: Request, res: Response) => {
  try {
    const { title, description, date, location } = req.body;
    const image = req.file ? `/uploads/avisos/${req.file.filename}` : null;

    if (!title || !description || !date || !location) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const [result] = await pool.execute(
      'INSERT INTO avisos (title, description, date, location, image) VALUES (?, ?, ?, ?, ?)',
      [title, description, date, location, image]
    );

    const avisoId = (result as any).insertId;
    const [createdRows] = await pool.execute('SELECT * FROM avisos WHERE id = ?', [avisoId]);
    const aviso = (createdRows as any[])[0];

    res.status(201).json({ success: true, data: aviso });

  } catch (error) {
    console.error('Create aviso error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const updateAviso = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, description, date, location } = req.body;
    const image = req.file ? `/uploads/avisos/${req.file.filename}` : undefined;

    const updateData: any = {};
    if (title) updateData.title = title;
    if (description) updateData.description = description;
    if (date) updateData.date = date;
    if (location) updateData.location = location;
    if (image) updateData.image = image;

    const fields = Object.keys(updateData);
    const values = Object.values(updateData);

    if (fields.length === 0) return res.status(400).json({ success: false, message: 'No fields to update' });

    const setClause = fields.map(field => `${field} = ?`).join(', ');
    await pool.execute(`UPDATE avisos SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [...values, id]);

    const [rows] = await pool.execute('SELECT * FROM avisos WHERE id = ?', [id]);
    const aviso = (rows as any[])[0];

    if (!aviso) return res.status(404).json({ success: false, message: 'Aviso not found' });

    res.json({ success: true, data: aviso });

  } catch (error) {
    console.error('Update aviso error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

export const deleteAviso = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [result] = await pool.execute('DELETE FROM avisos WHERE id = ?', [id]);
    const deleteResult = result as any;

    if (deleteResult.affectedRows === 0) return res.status(404).json({ success: false, message: 'Aviso not found' });

    res.json({ success: true, message: 'Aviso deleted successfully' });

  } catch (error) {
    console.error('Delete aviso error:', error);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
};
