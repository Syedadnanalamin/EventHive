import { z } from "zod";

export const createEventSchema = z.object({
    title: z.string().min(1, "Title is required"),

    description: z.string().min(1, "Description is required"),

    category: z.string().min(1, "Category is required"),

    date: z.string().datetime("Invalid date format"),

    location: z.string().min(1, "Location is required"),

    total_seats: z.number()
        .int("Seats must be an integer")
        .positive("Total seats must be greater than 0"),

    price: z.number()
        .nonnegative("Price cannot be negative")
        .refine(
            (value) => Math.round(value * 100) === value * 100,
            "Price can have maximum 2 decimal places"
        ),
});