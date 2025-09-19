import bcrypt from 'bcryptjs';
import { db } from '../database/connection.js';
const seedDatabase = async () => {
    try {
        console.log('🌱 Starting database seeding...');
        // Create admin user with correct password hash
        const hashedPassword = await bcrypt.hash('admin123', 12);
        await db.execute(`
      INSERT INTO users (email, password, role) 
      VALUES (?, ?, ?) 
      ON DUPLICATE KEY UPDATE password = VALUES(password), role = VALUES(role)
    `, ['admin@condominio.com', hashedPassword, 'admin']);
        console.log('✅ Admin user created/updated');
        console.log('📧 Email: admin@condominio.com');
        console.log('🔑 Password: admin123');
        // Add some sample reservations
        const sampleReservations = [
            {
                owner_name: 'João Silva Santos',
                apartment: '101',
                block: 'A',
                phone: '(61) 99999-1234',
                date: '2025-02-15',
                payment_type: 'resident',
                amount: 100.00,
                status: 'confirmed'
            },
            {
                owner_name: 'Maria Oliveira Costa',
                apartment: '205',
                block: 'B',
                phone: '(61) 98888-5678',
                date: '2025-02-22',
                payment_type: 'visitor',
                amount: 300.00,
                status: 'pending'
            },
            {
                owner_name: 'Carlos Eduardo Lima',
                apartment: '303',
                block: 'C',
                phone: '(61) 97777-9012',
                date: '2025-03-08',
                payment_type: 'resident',
                amount: 100.00,
                status: 'confirmed'
            }
        ];
        for (const reservation of sampleReservations) {
            await db.execute(`
        INSERT INTO reservations (owner_name, apartment, block, phone, date, payment_type, amount, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE status = VALUES(status)
      `, [
                reservation.owner_name,
                reservation.apartment,
                reservation.block,
                reservation.phone,
                reservation.date,
                reservation.payment_type,
                reservation.amount,
                reservation.status
            ]);
        }
        console.log('✅ Sample reservations created');
        // Add sample news
        const sampleNews = [
            {
                title: 'Assembleia Geral Ordinária - Março 2025',
                content: 'Convocamos todos os condôminos para a Assembleia Geral Ordinária que será realizada no dia 25 de março de 2025, às 19h, no salão de festas do condomínio. Pauta: aprovação das contas do exercício 2024, orçamento para 2025 e eleição do novo síndico.',
                image: null
            },
            {
                title: 'Manutenção da Piscina - Cronograma',
                content: 'Informamos que a piscina do condomínio passará por manutenção preventiva durante os dias 20 a 25 de janeiro de 2025. Durante este período, a área ficará interditada. Pedimos a compreensão de todos.',
                image: null
            }
        ];
        for (const news of sampleNews) {
            await db.execute(`
        INSERT INTO news (title, content, image)
        VALUES (?, ?, ?)
      `, [news.title, news.content, news.image]);
        }
        console.log('✅ Sample news created');
        // Add sample events
        const sampleEvents = [
            {
                title: 'Festa Junina do Condomínio',
                description: 'Tradicional festa junina com comidas típicas, quadrilha e muito forró! Traje caipira será bem-vindo.',
                date: '2025-06-20 18:00:00',
                location: 'Salão de Festas'
            },
            {
                title: 'Reunião do Conselho Consultivo',
                description: 'Reunião mensal do conselho para discussão de melhorias e questões administrativas.',
                date: '2025-02-15 19:30:00',
                location: 'Sala de Reuniões'
            }
        ];
        for (const event of sampleEvents) {
            await db.execute(`
        INSERT INTO events (title, description, date, location)
        VALUES (?, ?, ?, ?)
      `, [event.title, event.description, event.date, event.location]);
        }
        console.log('✅ Sample events created');
        console.log('🎉 Database seeding completed successfully!');
    }
    catch (error) {
        console.error('❌ Seeding failed:', error);
        throw error;
    }
    finally {
        await db.end();
    }
};
// Run seeding if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
    seedDatabase().catch(console.error);
}
export default seedDatabase;
