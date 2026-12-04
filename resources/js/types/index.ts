export type UserRole = 'owner' | 'staff';

export type DpType = 'fixed' | 'percentage';

export interface AuthUser {
    id: number;
    business_id: number | null;
    name: string;
    email: string;
    role: UserRole;
    is_active: boolean;
}

export interface Business {
    id: number;
    owner_user_id: number | null;
    name: string;
    slug: string;
    description: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
    google_maps_url: string | null;
    timezone: 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura';
    booking_interval: number;
    is_active: boolean;
    require_dp: boolean;
    dp_type: DpType;
    dp_amount: string;
    payment_instructions: string | null;
}

export interface SharedAuth {
    user: AuthUser | null;
    business: Business | null;
}

export interface SharedPageProps {
    name: string;
    status: string | null;
    auth: SharedAuth;
    [key: string]: unknown;
}
