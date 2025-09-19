import { Request, Response } from 'express';
import multer from 'multer';
export declare const upload: multer.Multer;
export declare const getNews: (req: Request, res: Response) => Promise<void>;
export declare const getNewsById: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const createNews: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const updateNews: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const deleteNews: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
