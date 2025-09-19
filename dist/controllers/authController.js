import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import ms from "ms";
import { pool } from "../database/connection.js";
// JWT config
const JWT_SECRET = process.env.JWT_SECRET || "your-super-secret-jwt-key";
const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN || "7d");
export const signin = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }
        // Buscar usuário no banco
        const [rows] = await pool.execute("SELECT * FROM users WHERE email = ? OR username = ?", [email, email]);
        const users = rows;
        const user = users[0];
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
            });
        }
        // Verificar senha
        const isValidPassword = await bcrypt.compare(password, user.password);
        if (!isValidPassword) {
            return res.status(401).json({
                success: false,
                message: "Invalid credentials",
            });
        }
        // Gerar token JWT
        const payload = {
            userId: user.id,
            email: user.email,
            role: user.role,
        };
        // options usando ms() para converter string em número de milissegundos
        const options = { expiresIn: ms(JWT_EXPIRES_IN) / 1000 }; // jwt espera segundos
        const token = jwt.sign(payload, JWT_SECRET, options);
        res.json({
            success: true,
            data: {
                user: {
                    id: user.id,
                    email: user.email,
                    role: user.role,
                    createdAt: user.created_at,
                },
                token,
            },
        });
    }
    catch (error) {
        console.error("Signin error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
export const getProfile = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        const userId = req.user.userId;
        const [rows] = await pool.execute("SELECT id, email, role, created_at FROM users WHERE id = ?", [userId]);
        const users = rows;
        const user = users[0];
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }
        res.json({
            success: true,
            data: {
                id: user.id,
                email: user.email,
                role: user.role,
                createdAt: user.created_at,
            },
        });
    }
    catch (error) {
        console.error("Get profile error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
export const refreshToken = async (req, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        const payload = {
            userId: req.user.userId,
            email: req.user.email,
            role: req.user.role,
        };
        const options = { expiresIn: ms(JWT_EXPIRES_IN) / 1000 };
        const token = jwt.sign(payload, JWT_SECRET, options);
        res.json({
            success: true,
            data: { token },
        });
    }
    catch (error) {
        console.error("Refresh token error:", error);
        res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
