import PDFDocument from 'pdfkit';
export const generateBoleto = async (reservation, reservations) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument();
            const buffers = [];
            doc.on('data', buffers.push.bind(buffers));
            doc.on('end', () => {
                const pdfData = Buffer.concat(buffers);
                resolve(pdfData);
            });
            if (reservation && !reservations) {
                // Generate boleto for single reservation
                generateSingleBoleto(doc, reservation);
            }
            else if (reservations) {
                // Generate report for multiple reservations
                generateReservationsReport(doc, reservations);
            }
            doc.end();
        }
        catch (error) {
            reject(error);
        }
    });
};
const generateSingleBoleto = (doc, reservation) => {
    // Header
    doc.fontSize(20).text('BOLETO DE PAGAMENTO', 50, 50);
    doc.fontSize(16).text('Residencial Villa Verde', 50, 80);
    // Reservation details
    doc.fontSize(12).text(`Nome: ${reservation.owner_name}`, 50, 120);
    doc.text(`Apartamento: ${reservation.apartment}/${reservation.block}`, 50, 140);
    doc.text(`Telefone: ${reservation.phone}`, 50, 160);
    doc.text(`Data da Reserva: ${new Date(reservation.date).toLocaleDateString('pt-BR')}`, 50, 180);
    doc.text(`Tipo: ${reservation.payment_type === 'resident' ? 'Morador' : 'Visitante'}`, 50, 200);
    // Amount
    doc.fontSize(16).text(`Valor: R$ ${reservation.amount.toFixed(2)}`, 50, 240);
    // Payment instructions
    doc.fontSize(12).text('Instruções de Pagamento:', 50, 280);
    doc.text('1. Este boleto deve ser pago até a data da reserva', 70, 300);
    doc.text('2. Após o pagamento, as chaves serão entregues na portaria', 70, 320);
    doc.text('3. A taxa de limpeza é obrigatória para uso do salão', 70, 340);
    // Footer
    doc.fontSize(10).text('Condominio Parque Riacho 11', 50, 700);
    doc.text('www.villaverde.com.br | (61) 98348-6146', 50, 715);
};
const generateReservationsReport = (doc, reservations) => {
    // Header
    doc.fontSize(20).text('RELATÓRIO DE RESERVAS', 50, 50);
    doc.fontSize(16).text('Residencial Villa Verde', 50, 80);
    // Date range
    if (reservations.length > 0) {
        const firstDate = new Date(reservations[0].date);
        doc.fontSize(12).text(`Período: ${firstDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}`, 50, 120);
    }
    // Table header
    let yPosition = 160;
    doc.fontSize(10);
    doc.text('Data', 50, yPosition);
    doc.text('Nome', 120, yPosition);
    doc.text('Apto', 250, yPosition);
    doc.text('Telefone', 300, yPosition);
    doc.text('Tipo', 400, yPosition);
    doc.text('Valor', 450, yPosition);
    doc.text('Status', 500, yPosition);
    // Draw line
    doc.moveTo(50, yPosition + 15).lineTo(550, yPosition + 15).stroke();
    // Table content
    yPosition += 25;
    reservations.forEach((reservation) => {
        if (yPosition > 700) {
            doc.addPage();
            yPosition = 50;
        }
        const date = new Date(reservation.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
        const firstName = reservation.owner_name.split(' ')[0];
        doc.text(date, 50, yPosition);
        doc.text(firstName, 120, yPosition);
        doc.text(`${reservation.apartment}/${reservation.block}`, 250, yPosition);
        doc.text(reservation.phone, 300, yPosition);
        doc.text(reservation.payment_type === 'resident' ? 'Morador' : 'Visitante', 400, yPosition);
        doc.text(`R$ ${reservation.amount.toFixed(2)}`, 450, yPosition);
        doc.text(reservation.status, 500, yPosition);
        yPosition += 20;
    });
    // Summary
    yPosition += 20;
    const totalReservations = reservations.length;
    const totalAmount = reservations.reduce((sum, r) => sum + r.amount, 0);
    doc.fontSize(12);
    doc.text(`Total de Reservas: ${totalReservations}`, 50, yPosition);
    doc.text(`Valor Total: R$ ${totalAmount.toFixed(2)}`, 50, yPosition + 20);
    // Footer
    doc.fontSize(10).text(`Relatório gerado em ${new Date().toLocaleDateString('pt-BR')}`, 50, yPosition + 60);
};
