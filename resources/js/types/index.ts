export type UserRole = 'owner' | 'staff';

export type DpType = 'fixed' | 'percentage';

export type TimezoneOption = 'Asia/Jakarta' | 'Asia/Makassar' | 'Asia/Jayapura';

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
    timezone: TimezoneOption;
    booking_interval: number;
    is_active: boolean;
    require_dp: boolean;
    dp_type: DpType;
    dp_amount: string;
    payment_instructions: string | null;
}

export interface ServiceItem {
    id: number;
    business_id: number;
    name: string;
    description: string | null;
    duration_minutes: number;
    price: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface StaffItem {
    id: number;
    business_id: number;
    user_id: number | null;
    name: string;
    email: string | null;
    phone: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface StaffListItem extends StaffItem {
    service_count: number;
    schedule_count: number;
    has_login_account: boolean;
}

export interface StaffScheduleItem {
    id: number;
    business_id: number;
    staff_id: number;
    day_of_week: number;
    start_time: string;
    end_time: string;
    is_active: boolean;
}

export interface BlockedTimeItem {
    id: number;
    business_id: number;
    staff_id: number | null;
    start_at: string;
    end_at: string;
    reason: string | null;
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
