import jwt from 'jsonwebtoken';
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';
// Middleware de autenticação
export const authenticate = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Access token is required'
            });
        }
        const token = authHeader.substring(7); // Remove 'Bearer ' prefix
        // jwt.verify já retorna JwtPayload
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    }
    catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            return res.status(401).json({
                success: false,
                message: 'Invalid access token'
            });
        }
        console.error('Authentication error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
};
// Middleware para rotas de admin
export const requireAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(403).json({
            success: false,
            message: 'Access denied'
        });
    }
    // Aqui você pode validar se user.role === 'admin'
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Admin access required'
        });
    }
    next();
};
