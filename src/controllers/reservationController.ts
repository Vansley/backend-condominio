import { Request, Response } from 'express';
import { pool } from '../database/connection.js';
import { generateBoleto } from '../services/pdfService.js';
import { sendWhatsAppNotification } from '../services/whatsappService.js';

export const getReservations = async (req: Request, res: Response) => {
  try {
    const { month, year } = req.query;
    
    let query = 'SELECT * FROM reservations';
    const params: any[] = [];

    if (month && year) {
      query += ' WHERE MONTH(date) = ? AND YEAR(date) = ?';
      params.push(month, year);
    }

    query += ' ORDER BY date ASC';

    const [rows] = await pool.execute(query, params);

    res.json({
      success: true,
      data: rows
    });

  } catch (error) {
    console.error('Get reservations error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const getReservationById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      'SELECT * FROM reservations WHERE id = ?',
      [id]
    );

    const reservation = (rows as any[])[0];

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reserva não encontrada'
      });
    }

    res.json({
      success: true,
      data: reservation
    });

  } catch (error) {
    console.error('Get reservation by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};


export const createReservation = async (req: Request, res: Response) => {
  try {
    const { owner_name, apartment, block, phone, date, paymentType, amount } = req.body;

    // Default status
    const finalStatus = req.body.status || 'pending';

    // Validate required fields (status não é necessário)
    if (!owner_name || !apartment || !block || !phone || !date || !paymentType) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required'
      });
    }

    // Check if date is already reserved
    const [existingRows] = await pool.execute(
      'SELECT id FROM reservations WHERE date = ? AND status != ?',
      [date, 'cancelled']
    );

    const existing = existingRows as any[];
    if (existing.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Esta data já está reservada'
      });
    }

    // Create reservation
    const [result] = await pool.execute(
      `INSERT INTO reservations (owner_name, apartment, block, phone, date, status, payment_type, amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [owner_name, apartment, block, phone, date, finalStatus, paymentType, amount]
    );

    const insertResult = result as any;
    const reservationId = insertResult.insertId;

    // Get the created reservation
    const [createdRows] = await pool.execute(
      'SELECT * FROM reservations WHERE id = ?',
      [reservationId]
    );

    const reservation = (createdRows as any[])[0];

    // Send WhatsApp notification
    try {
      await sendWhatsAppNotification(
        process.env.SINDICO_PHONE || '+5561983486146',
        `Reserva feita no nome de ${owner_name} - Apto ${apartment}/${block} - Tel ${phone}\nRegistrado na ata de reservas\nStatus: ${finalStatus}`
      );
    } catch (whatsappError) {
      console.error('WhatsApp notification failed:', whatsappError);
    }

    res.status(201).json({
      success: true,
      data: reservation
    });

  } catch (error) {
    console.error('Create reservation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const updateReservation = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const fields = Object.keys(updateData);
    const values = Object.values(updateData);
    
    if (fields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    const setClause = fields.map(field => `${field} = ?`).join(', ');
    
    await pool.execute(
      `UPDATE reservations SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [...values, id]
    );

    // Get updated reservation
    const [rows] = await pool.execute(
      'SELECT * FROM reservations WHERE id = ?',
      [id]
    );

    const reservation = (rows as any[])[0];

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found'
      });
    }

    res.json({
      success: true,
      data: reservation
    });

  } catch (error) {
    console.error('Update reservation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const deleteReservation = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [result] = await pool.execute(
      'DELETE FROM reservations WHERE id = ?',
      [id]
    );

    const deleteResult = result as any;

    if (deleteResult.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found'
      });
    }

    res.json({
      success: true,
      message: 'Reservation deleted successfully'
    });

  } catch (error) {
    console.error('Delete reservation error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const getAvailableDates = async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.execute(
      'SELECT date FROM reservations WHERE status != ? ORDER BY date',
      ['cancelled']
    );

    const reservedDates = (rows as any[]).map(row => row.date);

    res.json({
      success: true,
      data: reservedDates
    });

  } catch (error) {
    console.error('Get available dates error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const getUnavailableDates = async (_req: Request, res: Response) => {
  try {
    const [rows] = await pool.execute(
      'SELECT date FROM reservations WHERE status = ? ORDER BY date',
      ['confirmed']
    );

    const reservedDates = (rows as any[]).map(row =>
      new Date(row.date).toISOString().split('T')[0]
    );

    res.json({
      success: true,
      data: reservedDates,
    });
  } catch (error) {
    console.error('Get unavailable dates error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
};

export const generateReservationBoleto = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.execute(
      'SELECT * FROM reservations WHERE id = ?',
      [id]
    );

    const reservation = (rows as any[])[0];

    if (!reservation) {
      return res.status(404).json({
        success: false,
        message: 'Reservation not found'
      });
    }

    const pdfBuffer = await generateBoleto(reservation);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="boleto-${id}.pdf"`);
    res.send(pdfBuffer);

  } catch (error) {
    console.error('Generate boleto error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};

export const generateReservationsReport = async (req: Request, res: Response) => {
  try {
    const { month, year } = req.query;

    if (!month || !year) {
      return res.status(400).json({
        success: false,
        message: 'Month and year are required'
      });
    }

    const [rows] = await pool.execute(
      'SELECT * FROM reservations WHERE MONTH(date) = ? AND YEAR(date) = ? ORDER BY date ASC',
      [month, year]
    );

    const reservations = rows as any[];
    const pdfBuffer = await generateBoleto(null, reservations);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="relatorio-${month}-${year}.pdf"`);
    res.send(pdfBuffer);

  } catch (error) {
    console.error('Generate report error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
};