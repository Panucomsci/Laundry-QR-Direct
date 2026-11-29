import { toast } from 'sonner';
import { api } from '../api';
import { API_ENDPOINTS } from '../config';

export interface ReqNew {
    userId: number
    amount: number
    devId: number
    time: number
    programId: number
    paymentId?: number
    modifierId?: number
}

export interface ReqUpdate {
    devId: number
    txId: number
    status: number
}

interface PaymentResponse {
    data: Payment
    resultCode: number
    resultText: string
}

export interface Payment {
    txId: number
    devId: number
    stationId: number
    ownerId: number
    createdAt: string
    amount: number
    customerId: number
    tagQrcode: string
    tagRef1: string
    status: number
    statusDesc: string
    createFrom: string
    updatedAt: string
    modeId: number
    serviceId: number
    serviceDesc: string
    time: string
    coin: number
    bill: number
    paymentId: number
    paymentName: string
    amountDefaults: number
    payId: number
    programId: number
    remainTime: number
}

export class PaymentService {
    static async new(data: ReqNew) {
        const response = await api.post<PaymentResponse>(`/api/proxy/spq/${API_ENDPOINTS.PAYMENT}`, data);
        return response.data;
    }

    static async tran(txId: string) {
        const response = await api.get<PaymentResponse>(`/api/proxy/spq/${API_ENDPOINTS.TRANS}${txId}`);
        return response.data;
    }

    static async tran_tmn(txId: string) {
        const response = await api.post<PaymentResponse>(`/api/proxy/spq/${API_ENDPOINTS.TRANS_TMN}`);
        return response.data;
    }

    static async update(data: ReqUpdate) {
        const response = await api.post<PaymentResponse>(`/api/proxy/spq/${API_ENDPOINTS.UPDATE_TRANS}`, data);
        return response.data;
    }
}