import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { db } from '../database/connection.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const runMigrations = async () => {
    try {
        console.log('🚀 Starting database migrations...');
        // Read and execute migration file
        const migrationPath = join(__dirname, '001_create_tables.sql');
        const migrationSQL = readFileSync(migrationPath, 'utf8');
        // Split SQL statements by semicolon and execute each one
        const statements = migrationSQL
            .split(';')
            .map(statement => statement.trim())
            .filter(statement => statement.length > 0 && !statement.startsWith('--') && !statement.startsWith('/*'));
        for (const statement of statements) {
            try {
                await db.execute(statement);
                console.log('✅ Executed:', statement.substring(0, 50) + '...');
            }
            catch (error) {
                if (!error.message.includes('already exists')) {
                    console.error('❌ Error executing statement:', error);
                    throw error;
                }
            }
        }
        console.log('✅ All migrations completed successfully!');
    }
    catch (error) {
        console.error('❌ Migration failed:', error);
        throw error;
    }
    finally {
        await db.end();
    }
};
// Run migrations if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
    runMigrations().catch(console.error);
}
export default runMigrations;
