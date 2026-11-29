"use client";

import { PaymentService } from "@/service/api/usePayment";
import { useAppStore } from "@/store/useAppStore";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { useTranslation } from "@/lib/useTranslation";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

export default function StatusPage({ params }: { params: Promise<{ id: string }> }) {
    const { t } = useTranslation();
    const { id } = use(params);
    const status = Number(id.at(-1));
    const txId = id.slice(0, -1);
    const router = useRouter();

    const [curStatus, setCurStatus] = useState(status);
    const [timeLeft, setTimeLeft] = useState(0);

    const getInfo = async () => {
        const res = await PaymentService.tran(txId).catch(() => null);
        const s = res?.data?.status ?? 0;
        const t = res?.data?.remainTime ?? 0;
        setCurStatus(s);
        setTimeLeft(t);
    };

    useEffect(() => {
        getInfo();
        const infoInterval = setInterval(() => getInfo(), 10000);
        return () => clearInterval(infoInterval);
    }, []);

    useEffect(() => {
        useAppStore.persist.clearStorage();
        if (curStatus >= 7) router.replace(`/speed-queen/${txId}/expired`);
    }, [curStatus, id, router]);

    useEffect(() => {
        if (curStatus !== 3) return;
        const interval = setInterval(() => setTimeLeft((t) => (t > 0 ? t - 1 : 0)), 1000);
        return () => clearInterval(interval);
    }, [curStatus]);

    useEffect(() => {
        const handler = () => !document.hidden && getInfo();
        document.addEventListener("visibilitychange", handler);
        return () => document.removeEventListener("visibilitychange", handler);
    }, []);

    const hours = Math.floor(timeLeft / 3600);
    const minutes = Math.floor((timeLeft % 3600) / 60);
    const seconds = timeLeft % 60;

    const STATUS_TEXT: Record<number, string> = {
        2: t('status.pending'),
        3: t('status.working'),
        4: t('status.success'),
        5: t('status.cancelled'),
        6: t('status.retry'),
        7: t('status.timeout'),
        8: t('status.error'),
        9: t('status.failed'),
    };

    return (
        <div className="flex flex-col max-w-md mx-auto pt-10 px-6 gap-5">
            <Button type="button" variant="default" className="items-center gap-2" onClick={router.back}>
                <ArrowLeft className="w-4 h-4" />{t('global.back_home')}
            </Button>
            <div className="p-5 bg-white border rounded-lg shadow-lg animate-in fade-in-20 slide-in-from-right-20 duration-1000 text-center">
                <p className="text-xl font-semibold">
                    {STATUS_TEXT[curStatus] ?? t('status.unknown')}
                </p>

                {curStatus === 3 && timeLeft > 0 && (
                    <div className="mt-4 text-sm flex items-center justify-center gap-2">
                        {t('status.remaining_time')}:
                        {hours > 0 && (
                            <span className="text-2xl font-bold">{hours} {t('status.hours')}</span>
                        )}
                        {minutes > 0 && (
                            <span className="text-2xl font-bold">{minutes} {t('status.minutes')}</span>
                        )}
                        <span className="text-2xl font-bold">{seconds} {t('status.seconds')}</span>
                    </div>
                )}
            </div>
        </div >
    );
}
