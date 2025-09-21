import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

dotenv.config();

console.log('Loaded DB_HOST:', process.env.DB_HOST);
console.log('Loaded DB_USER:', process.env.DB_USER);
console.log('Loaded DB_NAME:', process.env.DB_NAME);

const dbConfig = {
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 60000,
  charset: 'utf8mb4'
};


// Create connection pool
export const pool = mysql.createPool(dbConfig);

// Test connection and initialize database
export const initDatabase = async () => {
  try {
    // Test pool connection
    const poolConnection = await pool.getConnection();
    console.log('✅ Database connection established to Hostinger MySQL');
    console.log(`📊 Connected to database: ${dbConfig.database}`);
    poolConnection.release();

    // Run migrations
    await runMigrations();
  } catch (error) {
    console.error('❌ Database connection failed to Hostinger:', error);
    console.error('Connection details:', {
      host: dbConfig.host,
      user: dbConfig.user,
      database: dbConfig.database,
      port: dbConfig.port
    });
    throw error;
  }
};

const runMigrations = async () => {
  try {
    console.log('🔄 Running database migrations...');

    // Create users table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(255) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role ENUM('admin', 'user') DEFAULT 'admin',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_email (email),
        INDEX idx_username (username)
      )
    `);

    // Create reservations table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS reservations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        owner_name VARCHAR(255) NOT NULL,
        apartment VARCHAR(50) NOT NULL,
        block VARCHAR(50) NOT NULL,
        phone VARCHAR(20) NOT NULL,
        date DATE NOT NULL,
        status ENUM('pending', 'confirmed', 'cancelled') DEFAULT 'pending',
        payment_type ENUM('resident', 'visitor') DEFAULT 'resident',
        amount DECIMAL(10,2) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY unique_date (date),
        INDEX idx_date (date),
        INDEX idx_status (status),
        INDEX idx_apartment (apartment, block)
      )
    `);

    // Create news table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS news (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(500) NOT NULL,
        content TEXT NOT NULL,
        image VARCHAR(500),
        attachments JSON,
        published BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_created_at (created_at),
        INDEX idx_published (published),
        FULLTEXT KEY fulltext_search (title, content)
      )
    `);

    // Create documents table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS documents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(500) NOT NULL,
        filename VARCHAR(255) NOT NULL,
        file_path VARCHAR(500) NOT NULL,
        category ENUM('ata', 'regulamento', 'comunicado', 'outros') NOT NULL,
        uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_category (category),
        INDEX idx_uploaded_at (uploaded_at)
      )
    `);

    // Create events table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS events (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(500) NOT NULL,
        description TEXT NOT NULL,
        date DATETIME NOT NULL,
        location VARCHAR(255) NOT NULL,
        image VARCHAR(500),
        published BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_date (date),
        INDEX idx_location (location),
        INDEX idx_published (published)
      )
    `);

    // Create avisos table
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS avisos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(500) NOT NULL,
        description TEXT NOT NULL,
        date DATETIME NOT NULL,
        location VARCHAR(255) NOT NULL,
        image VARCHAR(500),
        published BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_date (date),
        INDEX idx_location (location),
        INDEX idx_published (published)
      )
    `);

    // Insert default admin user if not exists
    const [adminExists] = await pool.execute(
      'SELECT id FROM users WHERE email = ? OR username = ?',
      [process.env.ADMIN_EMAIL || 'admin@condominio.com', 'admin']
    );

    if ((adminExists as any[]).length === 0) {
      const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
      const hashedPassword = await bcrypt.hash(adminPassword, 12);

      await pool.execute(
        'INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)',
        ['admin', process.env.ADMIN_EMAIL || 'admin@condominio.com', hashedPassword, 'admin']
      );

      console.log('✅ Default admin user created successfully');
      console.log('📧 Email:', process.env.ADMIN_EMAIL || 'admin@condominio.com');
      console.log('🔑 Password:', adminPassword);
    } else {
      console.log('ℹ️  Admin user already exists');
    }

    // Add sample data if tables are empty
    await seedSampleData();

    console.log('✅ Database migrations completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
};

const seedSampleData = async () => {
  try {
    // Check if reservations table is empty and add sample data
    const [reservations] = await pool.execute('SELECT COUNT(*) as count FROM reservations');
    const reservationCount = (reservations as any[])[0].count;

    if (reservationCount === 0) {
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
        await pool.execute(`
          INSERT INTO reservations (owner_name, apartment, block, phone, date, payment_type, amount, status)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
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
    }

    // Check if news table is empty and add sample data
    const [news] = await pool.execute('SELECT COUNT(*) as count FROM news');
    const newsCount = (news as any[])[0].count;

    if (newsCount === 0) {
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
        },
        {
          title: 'Novos Horários da Portaria',
          content: 'A partir do dia 1º de fevereiro de 2025, a portaria funcionará com novos horários nos finais de semana: sábados das 8h às 18h e domingos das 8h às 16h. Durante os demais horários, utilize o interfone para contato.',
          image: null
        }
      ];

      for (const newsItem of sampleNews) {
        await pool.execute(`
          INSERT INTO news (title, content, image)
          VALUES (?, ?, ?)
        `, [newsItem.title, newsItem.content, newsItem.image]);
      }

      console.log('✅ Sample news created');
    }

    // Check if events table is empty and add sample data
    const [events] = await pool.execute('SELECT COUNT(*) as count FROM events');
    const eventsCount = (events as any[])[0].count;

    if (eventsCount === 0) {
      const sampleEvents = [
        {
          title: 'Festa Junina do Condomínio',
          description: 'Tradicional festa junina com comidas típicas, quadrilha e muito forró! Traje caipira será bem-vindo.',
          date: '2025-06-20 18:00:00',
          location: 'Salão de Festas',
          image: null
        },
        {
          title: 'Reunião do Conselho Consultivo',
          description: 'Reunião mensal do conselho para discussão de melhorias e questões administrativas.',
          date: '2025-02-15 19:30:00',
          location: 'Sala de Reuniões',
          image: null
        },
        {
          title: 'Workshop de Jardinagem',
          description: 'Aprenda técnicas de jardinagem e cultivo de plantas ornamentais com especialista.',
          date: '2025-03-10 09:00:00',
          location: 'Área Verde',
          image: null
        }
      ];

      for (const event of sampleEvents) {
        await pool.execute(`
          INSERT INTO events (title, description, date, location, image)
          VALUES (?, ?, ?, ?, ?)
        `, [event.title, event.description, event.date, event.location, event.image]);
      }

      console.log('✅ Sample events created');
    }

    // Seed sample avisos data if table is empty
    const [avisos] = await pool.execute('SELECT COUNT(*) as count FROM avisos');
    const avisosCount = (avisos as any[])[0].count;

    if (avisosCount === 0) {
      const sampleAvisos = [
        {
          title: 'Assembleia Geral Extraordinária',
          description: 'Convocamos todos os condôminos para a Assembleia Geral Extraordinária que será realizada no dia 30 de setembro de 2025, às 18h, no salão de festas.',
          date: '2025-09-30 18:00:00',
          location: 'Salão de Festas',
          image: null
        },
        {
          title: 'Manutenção da Iluminação do Condomínio',
          description: 'Aviso sobre manutenção programada da iluminação das áreas comuns nos dias 25 e 26 de setembro. Pode haver interrupções temporárias.',
          date: '2025-09-25 08:00:00',
          location: 'Áreas Comuns',
          image: null
        },
        {
          title: 'Fechamento Temporário da Piscina',
          description: 'A piscina ficará fechada para limpeza e manutenção nos dias 28 e 29 de setembro. Agradecemos a compreensão.',
          date: '2025-09-28 07:00:00',
          location: 'Área da Piscina',
          image: null
        }
      ];

      for (const aviso of sampleAvisos) {
        await pool.execute(`
      INSERT INTO avisos (title, description, date, location, image)
      VALUES (?, ?, ?, ?, ?)
    `, [aviso.title, aviso.description, aviso.date, aviso.location, aviso.image]);
      }

      console.log('✅ Sample avisos created');
    }

  } catch (error) {
    console.error('❌ Sample data seeding failed:', error);
  }
};

// Export pool as default and named export for compatibility
export default pool;
export { pool as db };