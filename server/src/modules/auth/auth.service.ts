import { compare, genSalt, hash } from "bcrypt-ts";
import { Iuser, Luser } from "./auth.interface";
import { pool } from "../../db";
import jwt from "jsonwebtoken";
import config from "../../config";

const createUserIntoDb = async (payload: Iuser) => {
    const { name, email, password, role } = payload;
    const salt = await genSalt(10);
    const hashPassword = await hash(password, salt);



    const result = await pool.query(
        `
  INSERT INTO users (name,email,password,role) VALUES
  ($1,$2,$3,COALESCE($4,'attendee')) RETURNING * 
    `,
        [name, email, hashPassword, role],
    );
    // console.log(result);
    delete result.rows[0].password;
    return result.rows[0];
};


const logIntoDb = async (payload: Luser) => {

    // check if the user exists
    // check if the password is correct

    const { email, password } = payload;

    const user = await pool.query(
        `
    SELECT * FROM users WHERE email=$1    
        `,
        [email],
    );
    if (user.rowCount == 0) {

        throw new Error("Invalid email or password");
    }



    const matchPassword = await compare(password, user.rows[0].password);

    if (!matchPassword) {

        throw new Error("Invalid email or password");

    }




    const jwtPayload = {

        id: user.rows[0].id,
        role: user.rows[0].role
    }

    const accessToken = jwt.sign(jwtPayload, config.jwt_sicret, {
        expiresIn: "7d",
    });



    return {
        accessToken, user: {

            id: user.rows[0].id,
            name: user.rows[0].name,
            email: user.rows[0].email,
            role: user.rows[0].role
        }
    }

}



export const authService = {
    createUserIntoDb,
    logIntoDb


}