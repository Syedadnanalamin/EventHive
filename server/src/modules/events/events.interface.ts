
export interface Event {
    organizer_id: number,
    title: string;
    description: string;
    category: string; // e.g., 'tech' | 'music' | 'workshop'
    date: Date | string;
    location: string;
    total_seats: number;
    available_seats: number;
    price: number;
}