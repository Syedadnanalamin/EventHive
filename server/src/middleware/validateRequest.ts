import { NextFunction, Request, Response } from "express";
import { success, ZodObject } from "zod";

export const validRequest = (schema: ZodObject) => {

    return (req: Request, res: Response, next: NextFunction) => {
        const result = schema.safeParse(req.body);


        if (!result.success) {
            res.status(400).json({
                success: false,
                message: "Input validation failed",
                errors: result.error.issues.map((issue) => ({
                    field: issue.path.join("."),
                    message: issue.message
                }))
            });
            return;
        }

        req.body = result.data;
        next();

    }



}