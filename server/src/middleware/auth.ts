import { NextFunction, Request, Response } from "express";
import jwt, { JwtPayload } from 'jsonwebtoken';
import config from "../config";
import { pool } from "../db";
import { Role } from '../types/typse';

export const auth = (...roles: Role[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {

        const accessToken = req.headers.authorization as string;


        if (!accessToken) {

            return res.status(401).json({ success: false, message: "Unauthorized access" });
        }

        const decode = jwt.verify(accessToken, config.jwt_sicret) as JwtPayload;


        const user = await pool.query(
            `
    SELECT * FROM users WHERE id=$1
    `,
            [decode.id],
        );
        //   console.log(user.rows[0]);
        if (user.rowCount === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found!!",
            });
        }


        const authorizedUser = roles.includes(decode.role);

        if (!authorizedUser) {

            return res.status(403).json({
                success: false,
                message: " insufficient role permissions",
            });
        }

        req.user = {

            id: decode.id,

            role: decode.role
        }


        return next();

    }


}