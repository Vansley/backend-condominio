import { Request, Response } from 'express';
export declare const getReservations: (req: Request, res: Response) => Promise<void>;
export declare const createReservation: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const updateReservation: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const deleteReservation: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getAvailableDates: (_req: Request, res: Response) => Promise<void>;
export declare const generateReservationBoleto: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const generateReservationsReport: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
