import { Request, Response } from "express";
import { authService } from './auth.service';

const signup = async (req: Request, res: Response) => {

    try {

        const result = await authService.createUserIntoDb(req.body);

        res.status(201).json({ success: true, message: "User registered successfully", data: result });

    } catch (error: any) {

        if (error.code === "23505") {

            res.status(409).json({ success: false, message: "Email already registered", data: error })
        }
        else {

            res.status(400).json({ success: false, message: "Email already registered", data: error })
        }



    }


};


const login = async (req: Request, res: Response) => {

    try {
        const result = await authService.logIntoDb(req.body);

        res.status(200).json({ success: true, message: "login successfull", data: result })

    } catch (error: any) {

        if (error.message === "Invalid email or password") {
            res.status(401).json({ success: false, message: error?.message, error: error })

        }
        else {

            res.status(400).json({ success: false, message: "Validation failed", error: error })
        }



    }


};


export const authController = {

    signup,
    login
}