export const API_ENDPOINTS = {
    PROGRAM: "/device/v2/scan-qr/",
    PAYMENT: "/payment/qrcode",
    TRANS_TMN: "/payment/check-truemoney",
    TRANS: "/transaction/",
    UPDATE_TRANS: "/transaction/update",
};

export const STATUS_TRAN = {
    NEW: 1,
    PAID: 2,
    WORKING: 3,
    SUCCESS: 4,
    CANCEL: 5,
    RENEW: 6,
    TIMEOUT: 7,
    ERROR: 8,
    FAILED: 9
}

export const PAYMENT_TIME_KEY = "payment_time_key";