import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '../api';
import { API_ENDPOINTS } from '../config';
import { useTranslation } from '@/lib/useTranslation';
import { useEffect } from 'react';

interface ProgramResponse {
    device: Device
    rate: Rate
    modifierId: number
    modifierName: string
    topup: boolean
    resultCode: number
    resultText: string
}

export interface Device {
    devId: number
    devSerialNo: string
    devType: number
    devTypeDesc: string
    devName: string
    devStationId: number
    devCreatedAt: string
    devLastCheckin: string
    devLastActivate: string
    devVersion: string
    devConfigMin: string
    devConfigMax: string
    devTempCash: number
    devStatusOnline: string
    ownerId: number
    devStatus: number
    devState: string
    profileName: string
    payId: number
    index: number
    merchantId: string
    totalCoin: number
    totalBill: number
    stationProfile: StationProfile
    remainingCoin: number
    statusDoor: string
    remainTime: number
    notify: boolean
}

export interface StationProfile {
    id: number
    name: string
    ownerId: number
    giftPoint: boolean
    countryCode: string
    currency: string
    currencyRate: number
    speedQueenLocationId: string
    onlineQrCode: boolean
    onlineService: boolean
    onlineTrueMoney: boolean
}

export interface Rate {
    programId: number
    programName: string
    programNameEn: string
    image: string
    priceDefaults: number
    priceCurrent: number
    priceList: PriceList[]
}

export interface PriceList {
    time: number
    timeImage: string
    priceDefaults: number
    priceCurrent: number
}

export function useProgram(qr?: string) {
    const { t } = useTranslation();

    const query = useQuery<ProgramResponse, Error>({
        queryKey: ['program', qr],
        enabled: !!qr,

        queryFn: async () => {
            if (!qr) throw new Error('QR is required');

            const response = await api.get<ProgramResponse>(`/api/proxy/spq/${API_ENDPOINTS.PROGRAM}${qr}`);
            console.log(response);

            const data = response.data;

            if (data.resultCode === 200) {
                return data;
            }

            const msgMap: Record<number, string> = {
                284: t('machine.machine_not_available'),
                285: t('machine.machine_in_use'),
                289: t('machine.machine_in_use'),
                466: t('machine:notFound')
            };

            const msg = msgMap[data.resultCode] || `W-${data.resultCode || '000'} ${t('select.unknown_error')}`;
            throw new Error(msg);
        },
    });

    useEffect(() => {
        if (query.isError) {
            toast.error(t('machine.errorLoad'));
            console.error('useProgram error:', query.error);
        }
    }, [query.isError]);

    return query
}