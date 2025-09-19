export interface User {
    id: string;
    email: string;
    password: string;
    role: 'admin' | 'user';
    created_at: Date;
}
export interface Reservation {
    id: string;
    owner_name: string;
    apartment: string;
    block: string;
    phone: string;
    date: Date;
    status: 'pending' | 'confirmed' | 'cancelled';
    payment_type: 'resident' | 'visitor';
    amount: number;
    created_at: Date;
}
export interface News {
    id: string;
    title: string;
    content: string;
    image?: string;
    attachments?: string;
    created_at: Date;
    updated_at: Date;
}
export interface Document {
    id: string;
    title: string;
    filename: string;
    file_path: string;
    category: 'ata' | 'regulamento' | 'comunicado' | 'outros';
    uploaded_at: Date;
}
export interface Event {
    id: string;
    title: string;
    description: string;
    date: Date;
    location: string;
    created_at: Date;
}
export interface JwtPayload {
    userId: string;
    email: string;
    role: string;
}
