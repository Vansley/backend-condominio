import mysql from 'mysql2/promise';
export declare const pool: mysql.Pool;
export declare const initDatabase: () => Promise<void>;
export default pool;
export { pool as db };
