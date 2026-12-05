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

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';
export type DpStatus = 'unpaid' | 'paid' | 'waived';
export type BookingSource = 'public' | 'manual';

export interface CustomerItem {
    id: number;
    business_id: number;
    name: string;
    phone: string;
    email: string | null;
    notes: string | null;
}

export interface BookingItem {
    id: number;
    business_id: number;
    customer_id: number;
    service_id: number;
    staff_id: number;
    booking_reference: string;
    start_at: string;
    end_at: string;
    status: BookingStatus;
    service_name_snapshot: string;
    duration_minutes_snapshot: number;
    price_snapshot: string;
    dp_amount_required: string;
    dp_status: DpStatus;
    payment_id: string | null;
    payment_reference: string | null;
    payment_status: string | null;
    payment_qris_payload: string | null;
    paid_at: string | null;
    customer_notes: string | null;
    internal_notes: string | null;
    source: BookingSource;
    created_at: string;
    updated_at: string;
}

export interface AvailableSlot {
    start_at: string;
    end_at: string;
    formatted_time: string;
    staff_ids: number[];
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
