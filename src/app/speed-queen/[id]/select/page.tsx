"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Loader, Loader2 } from "lucide-react";
import { use, useEffect, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { Device, Rate, useProgram } from "@/service/api/useProgram";
import Image from "next/image";
import { PaymentService } from "@/service/api/usePayment";
import { toast } from "sonner";
import { useTranslation } from '@/lib/useTranslation';
import { useLocaleContext } from "@/lib/LocaleProvider";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/header";

export default function SelectPage({ params }: { params: Promise<{ id: string }> }) {
    const { t } = useTranslation();
    const { locale } = useLocaleContext();

    const hydrated = useAppStore((s) => s._hydrated);
    const device = useAppStore((s) => s.device);
    const setDevice = useAppStore((s) => s.setDevice);
    const program = useAppStore((s) => s.program);
    const setProgram = useAppStore((s) => s.setProgram);
    const pricelist = useAppStore((s) => s.pricelist);
    const setPriceList = useAppStore((s) => s.setPriceList);
    const setOrder = useAppStore((s) => s.setOrder);
    const modifierId = useAppStore((s) => s.modifierId);

    const resolvedParams = use(params);
    const id = resolvedParams.id;
    const router = useRouter();

    const { refetch } = useProgram(id);
    const [loading, setLoading] = useState(true);
    const [mDevice, setMDevice] = useState<Device | null>(null);
    const [mProgram, setMProgram] = useState<Rate | null>(null);
    const [loadingProgramId, setLoadingProgramId] = useState<number | null>(null);

    const NewTran = async (paymentId?: number) => {
        setLoadingProgramId(paymentId || 0);
        if (!device || !program) return;
        try {
            const res = await PaymentService.new({
                userId: 0,
                amount: pricelist ? pricelist?.priceCurrent : program?.priceCurrent,
                devId: device?.devId,
                time: pricelist?.time || 0,
                programId: program?.programId,
                paymentId: paymentId,
                modifierId: modifierId ?? 0
            });
            if (res?.resultCode === 200) {
                setOrder(res?.data);
                localStorage.setItem("txId", `${res?.data?.txId}`);
                setTimeout(() => router.replace(`/speed-queen/${paymentId === 1 ? "qr-payment" : "truemoney"}/payment`), 250);
            } else {
                const msgMap: Record<number, string> = {
                    284: t('select.machine_not_available'),
                    285: t('select.machine_in_use'),
                    289: t('select.machine_in_use'),
                    297: t('select.door_not_closed'),
                    3005: t('select.temporarily_unavailable')
                };

                const msg = msgMap[res?.resultCode ?? -1];
                toast.warning(msg || `W-${res?.resultCode || "000"} ${t('select.unknown_error')}`);
            }
        } catch (e) {
            console.error(e);
            toast.error(t('select.payment_error'));
        } finally {
            setLoadingProgramId(null);
        }
    };

    useEffect(() => {
        if (!id) return;

        const fetchData = async () => {
            try {
                const result = await refetch();

                if (result?.data) {
                    setDevice(result?.data?.device);

                    if (
                        result?.data?.device?.devTypeDesc.includes("อบ") ||
                        result?.data?.device?.devTypeDesc.includes("dry")
                    ) {
                        if (result?.data?.rate?.programId !== program?.programId) router.back();
                    } else if (
                        result?.data?.device?.devTypeDesc.includes("ซัก") ||
                        result?.data?.device?.devTypeDesc.includes("wash")
                    ) {
                        setProgram(result?.data?.rate);
                    }
                }

                if (result?.isError) toast.warning(result?.error.message);
            } catch (error) {
                toast.error(t("select.loading_error"));
            }
        }

        fetchData();
        const interval = setInterval(fetchData, 15000);
        return () => clearInterval(interval);
    }, [id]);

    useEffect(() => {
        setMDevice(device);
        setMProgram(program);
        setLoading(false);
    }, [id]);

    if (loading || !hydrated)
        return (
            <div className="flex flex-col items-center justify-center min-h-screen gap-5 px-5">
                <img
                    src="/images/ic_payqr.svg"
                    alt="logo"
                    width={300}
                    height={300}
                    draggable={false}
                />
                <Loader2 className="w-8 h-8 text-gray-400 animate-spin mb-2" />
            </div>
        );

    if (!mDevice || !mProgram)
        return (
            <div className="flex flex-col items-center justify-center min-h-screen gap-5 px-5">
                <img
                    src="/images/ic_payqr.svg"
                    alt="logo"
                    width={300}
                    height={300}
                    draggable={false}
                />
                <p className="text-gray-700 font-bold flex items-center gap-2">{t('select.no_data')}</p>
            </div>
        );

    return (
        <div className="p-4 space-y-2 max-w-md mx-auto relative">
            <Header device={mDevice} />

            <div className="flex flex-row items-center">
                <Button variant="ghost" onClick={router.back}>
                    <ArrowLeft />
                </Button>
                <h1 className="text-lg font-bold">{t('select.title')}</h1>
            </div>

            <div className="space-y-4">

                <div className="bg-white shadow-lg p-2 rounded-lg space-y-3">
                    <p className="font-bold text-md">{t('payment.details')}</p>
                    <div className="border-b border-dashed border-gray-300 my-3" />
                    <span className="text-sm flex justify-between items-center">{t('select.device_name')} <p className="text-md font-bold">{mDevice.devName}</p></span>
                    <span className="text-sm flex justify-between items-center">{t('select.program')}
                        <div className="flex flex-row items-center gap-1">
                            <img
                                src={mProgram?.image}
                                alt={`${mProgram?.image}`}
                                className="w-6 h-6 object-contain"
                                draggable={false}
                            />
                            <p className="text-md font-bold">{locale === 'th' ? mProgram.programName : mProgram.programNameEn}</p>
                        </div>
                    </span>
                    {pricelist && pricelist.time &&
                        <span className="text-sm flex justify-between items-center">{t('select.time')}
                            <div className="flex flex-row items-center gap-1">
                                <div className="relative inline-block">
                                    <img src="/images/ic_time.png" alt={`${pricelist.time} min`} className="w-8 h-8 object-contain" draggable={false} />
                                    <span className="absolute inset-0 top-[-2px] flex items-center justify-center tracking-tighter text-[12px] font-black text-[#9856BD]" draggable={false}>
                                        {pricelist.time}
                                    </span>
                                </div>
                                <p className="text-md font-bold">{pricelist.time} {t('select.minutes')}</p>
                            </div>
                        </span>
                    }
                    <div className="border-b border-dashed border-gray-300 my-3" />
                    <span className="text-sm flex justify-between items-center">
                        {t('select.price')}
                        <p className="text-2xl font-bold">{pricelist ? pricelist?.priceCurrent : mProgram.priceCurrent} {mDevice.stationProfile.currency || t('select.currency')}</p>
                    </span>
                </div>

                <div className="gap-5 items-center justify-center flex flex-row">
                    {device?.stationProfile?.onlineTrueMoney &&
                        <div
                            onClick={() => NewTran(6)}
                            className="flex-1 bg-white rounded-xl px-3 py-5 flex flex-col items-center gap-2 shadow-lg">
                            <span className="font-semibold text-lg">{t('select.truemoney')}</span>
                            {loadingProgramId === 6
                                ? <Loader className="w-16 h-16 text-gray-400 animate-spin mb-2" />
                                : <img src="/images/ic_tmn.png" alt={`payment`} className="w-20 h-20 object-contain" draggable={false} />

                            }
                        </div>
                    }
                    {device?.stationProfile?.onlineQrCode &&
                        <div
                            onClick={() => NewTran(1)}
                            className="flex-1 bg-white rounded-xl px-3 py-5 flex flex-col items-center gap-2 shadow-lg">
                            <span className="font-semibold text-lg">{t('select.qr')}</span>
                            {loadingProgramId === 1
                                ? <Loader className="w-16 h-16 text-gray-400 animate-spin mb-2" />
                                : <img src="/images/ic_qr.png" alt={`payment`} className="w-20 h-20 object-contain" draggable={false} />
                            }
                        </div>
                    }
                </div>
            </div>
        </div>
    );
}
