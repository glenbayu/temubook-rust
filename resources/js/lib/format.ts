export const DAY_OPTIONS = [
    { value: 1, label: 'Senin' },
    { value: 2, label: 'Selasa' },
    { value: 3, label: 'Rabu' },
    { value: 4, label: 'Kamis' },
    { value: 5, label: 'Jumat' },
    { value: 6, label: 'Sabtu' },
    { value: 7, label: 'Minggu' },
] as const;

export function getDayLabel(dayOfWeek: number): string {
    return DAY_OPTIONS.find((item) => item.value === dayOfWeek)?.label ?? `Hari ${dayOfWeek}`;
}

export function formatRupiah(amount: string | number | null | undefined): string {
    if (amount === null || amount === undefined || amount === '') {
        return 'Rp 0';
    }

    const raw = String(amount).trim();
    const [integerPart = '0'] = raw.split('.');
    const sanitized = integerPart.replace(/[^0-9-]/g, '') || '0';
    const numeric = BigInt(sanitized);
    const formatted = new Intl.NumberFormat('id-ID').format(numeric);

    return `Rp ${formatted}`;
}

export function formatDecimalInput(amount: string | number | null | undefined): string {
    if (amount === null || amount === undefined || amount === '') {
        return '0';
    }

    const raw = String(amount).trim();
    const [integerPart = '0', decimalPart] = raw.split('.');
    if (!decimalPart || /^0+$/.test(decimalPart)) {
        return integerPart;
    }

    return `${integerPart}.${decimalPart.replace(/0+$/, '')}`;
}

export function formatScheduleTime(value: string): string {
    return value.slice(0, 5);
}

export function formatBusinessDateTime(isoString: string, timezone: string): string {
    try {
        const date = new Date(isoString);
        if (Number.isNaN(date.getTime())) {
            return isoString;
        }

        return new Intl.DateTimeFormat('id-ID', {
            timeZone: timezone,
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false,
        }).format(date);
    } catch {
        return isoString;
    }
}

export function getTimezoneLabel(timezone: string): string {
    switch (timezone) {
        case 'Asia/Jakarta':
            return 'WIB (Asia/Jakarta)';
        case 'Asia/Makassar':
            return 'WITA (Asia/Makassar)';
        case 'Asia/Jayapura':
            return 'WIT (Asia/Jayapura)';
        default:
            return timezone;
    }
}
