import { Request, Response } from "express";
export interface JwtPayloadCustom {
    userId: number;
    email: string;
    role: string;
}
export interface AuthRequest extends Request {
    user?: JwtPayloadCustom;
}
export declare const signin: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getProfile: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const refreshToken: (req: AuthRequest, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
