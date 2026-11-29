"use client";

import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useEffect, useState, use, useRef } from "react";
import { toast } from "sonner";
import { Download, Loader, Loader2, Save } from "lucide-react";
import moment from "moment";
import { Device } from "@/service/api/useProgram";
import { STATUS_TRAN } from "@/service/config";
import { DownloadQR, GenerateQR, GenerateQRLogo, SaveQR } from "@/components/generate-qr";
import { Payment, PaymentService } from "@/service/api/usePayment";
import { useAppStore } from "@/store/useAppStore";
import Image from "next/image";
import { useTranslation } from "@/lib/useTranslation";
import { useLocaleContext } from "@/lib/LocaleProvider";
import { Header } from "@/components/header";

export default function PaymentPage({ params }: { params: Promise<{ id: string }> }) {
    const { t } = useTranslation();
    const { locale } = useLocaleContext();

    const hydrated = useAppStore((s) => s._hydrated);
    const device = useAppStore((s) => s.device);
    const order = useAppStore((s) => s.order);
    const program = useAppStore((s) => s.program);
    const pricelist = useAppStore((s) => s.pricelist);
    const paytime = useAppStore((s) => s.paytime);
    const topup = useAppStore((s) => s.topup);
    const setPayTime = useAppStore((s) => s.setPayTime);

    const resolvedParams = use(params);
    const id = resolvedParams.id;
    const isNavigating = useRef(false);
    const pathname = usePathname();
    const router = useRouter();
    const TOTAL_TIME = 3 * 60;

    const txId = typeof window !== "undefined" ? localStorage.getItem("txId") : null;

    const [flag, setFlag] = useState(0);
    const [timeLeft, setTimeLeft] = useState(TOTAL_TIME);
    const [qrImageUrl, setQrImageUrl] = useState<string | null>(order?.tagQrcode || "");
    const [qrImageUrlPrint, setQrImageUrlPrint] = useState<string | null>(null);
    const generateQRLogo = GenerateQRLogo();

    function usePaymentExitGuard(order?: Payment | null, device?: Device | null, isNavigatingRef?: React.RefObject<boolean>, t?: (key: string) => string) {
        const router = useRouter();
        const pushedRef = useRef(false);

        useEffect(() => {
            if (!order || !device) return;

            if (!pushedRef.current) {
                window.history.pushState({ preventBack: true }, "", window.location.href);
                pushedRef.current = true;
            }

            const sendCancel = () => {
                const data = JSON.stringify({ devId: device.devId, txId: order.txId, status: STATUS_TRAN.CANCEL });
                navigator.sendBeacon("/api/proxy/spq/transaction/update", data);
            };

            const onPopState = (e: PopStateEvent) => {
                if (isNavigatingRef?.current === true) return;

                const confirmMsg = t?.("payment.confirm_exit") || "คุณต้องการยกเลิกการชำระหรือไม่? การชำระเงินอาจไม่เสร็จสมบูรณ์";
                const confirmed = window.confirm(confirmMsg);

                if (confirmed) {
                    isNavigatingRef && (isNavigatingRef.current = true);
                    PaymentService.update({ devId: device.devId, txId: order.txId, status: STATUS_TRAN.CANCEL });
                    router.replace(`/speed-queen/${order.txId + "5"}/status`);
                } else {
                    window.history.pushState({ preventBack: true }, "", window.location.href);
                }
            };

            const onBeforeUnload = (e: BeforeUnloadEvent) => {
                e.preventDefault();
                e.returnValue = "";
            };

            window.addEventListener("popstate", onPopState);
            window.addEventListener("beforeunload", onBeforeUnload);
            window.addEventListener("pagehide", sendCancel);

            return () => {
                window.removeEventListener("popstate", onPopState);
                window.removeEventListener("beforeunload", onBeforeUnload);
                window.removeEventListener("pagehide", sendCancel);
            };
        }, [order, device, t]);
    }

    usePaymentExitGuard(order, device, isNavigating, t);

    useEffect(() => {
        if (!txId) return router.back();
        if (!paytime) setPayTime(Date.now().toString());
    }, [txId, paytime, setPayTime, router]);

    useEffect(() => {
        isNavigating.current = false;
    }, [pathname]);

    useEffect(() => {
        const handleVisibilityChange = async () => {
            if (!document.hidden && txId) {
                const res = await PaymentService.tran(txId);
                if (res?.resultCode === 200) {
                    if (res?.data?.status >= 2 && res?.data?.status !== 7) {
                        isNavigating.current = true;
                        router.replace(`/speed-queen/${txId + res?.data?.status}/status`);
                    }
                } else {
                    toast.error(`E-${res.resultCode} ${t('payment.error_status')}`);
                }
            }
        };
        document.addEventListener("visibilitychange", handleVisibilityChange);
        return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
    }, [order]);

    useEffect(() => {
        if (!qrImageUrl || !program || !device) return;
        generateQRLogo(qrImageUrl, "/images/ic_payqr.svg").then(setQrImageUrl);
        GenerateQR(qrImageUrl, "/images/ic_payqr.svg", device, program, pricelist ?? undefined).then(setQrImageUrlPrint);
    }, [qrImageUrl, program, device, generateQRLogo]);

    useEffect(() => {
        if (!device || !order || !txId || !paytime) return;

        setQrImageUrl(order?.tagQrcode);

        const getRemaining = () => TOTAL_TIME - Math.floor((moment().valueOf() - parseInt(paytime, 10)) / 1000);
        setTimeLeft(getRemaining());

        let lastEventTime = TOTAL_TIME;
        const interval = setInterval(async () => {
            const remaining = getRemaining();

            if (lastEventTime - remaining >= 10) {
                lastEventTime = remaining;
                const res = await PaymentService.tran(txId);
                if (res?.resultCode === 200) {
                    if (res?.data?.status >= 2) {
                        isNavigating.current = true;
                        router.replace(`/speed-queen/${txId + res?.data?.status}/status`);
                        return;
                    }
                } else {
                    toast.error(`E-${res.resultCode} ${t('payment.error_status')}`);
                }
            }

            if (remaining <= 0) {
                clearInterval(interval);
                toast.warning(t('payment.timeout'));
                isNavigating.current = true;
                PaymentService.update({ devId: device.devId, txId: Number(txId), status: STATUS_TRAN.TIMEOUT });
                router.replace(`/speed-queen/${txId}/expired`);
            } else {
                setTimeLeft(remaining);
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [device, order, txId, paytime, router]);

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;

    if (!hydrated) {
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
    }

    if (!program || !device || !order) {
        return (
            <div className="flex flex-col items-center justify-center min-h-screen gap-5 px-5">
                <img
                    src="/images/ic_payqr.svg"
                    alt="logo"
                    width={300}
                    height={300}
                    draggable={false}
                />
                <p className="text-gray-700 font-bold flex items-center gap-2">{t('payment.no_data')}</p>
            </div>
        );
    }

    return (
        <div className="p-4 space-y-2 max-w-md mx-auto relative">
            <Header device={device} />

            <h1 className="text-lg font-bold">{t('payment.title')}</h1>

            <div className="space-y-4">

                <div className="bg-white shadow-lg p-2 rounded-lg space-y-2">
                    <p className="font-bold text-md">{t('payment.details')}</p>
                    <div className="border-b border-dashed border-gray-300 my-3" />
                    <span className="text-sm flex justify-between items-center">{t('select.device_name')} <p className="text-md font-bold">{device.devName}</p></span>
                    <span className="text-sm flex justify-between items-center">{t('select.program')}
                        <div className="flex flex-row items-center gap-1">
                            <img
                                src={program?.image}
                                alt={`${program?.image}`}
                                className="w-6 h-6 object-contain"
                                draggable={false}
                            />
                            <p className="text-md font-bold">{locale === 'th' ? program.programName : program.programNameEn}</p>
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
                                <p className="text-md font-bold">{pricelist.time} {t('payment.minutes')}</p>
                            </div>
                        </span>
                    }
                    <span className="text-sm flex justify-between items-center">{t('payment.channel')} <p className="text-md font-bold capitalize">{id.includes('qr') ? t('payment.qr') : t('payment.truemoney')}</p></span>
                    <div className="border-b border-dashed border-gray-300 my-3" />
                    <span className="text-sm flex justify-between items-center">
                        {t('payment.price')}
                        <p className="text-2xl font-bold">{pricelist ? pricelist?.priceCurrent : program.priceCurrent} {device.stationProfile.currency || t('payment.currency')}</p>
                    </span>
                </div>

                <div className="bg-red-100 flex justify-center gap-2 text-red-700 p-2 rounded-lg">
                    <p className="text-md font-bold text-red-600">{t('payment.remaining_time')}</p>
                    <p className="text-md font-bold text-red-600">{minutes !== 0 && `${minutes} ${t('payment.minutes')}`} {seconds} {t('payment.seconds')}</p>
                </div>

                {(id.includes("true") && order?.tagQrcode) ? (
                    <div className="max-w-xs mx-auto gap-2 flex flex-col">
                        <div
                            onClick={() => {
                                window.open(order?.tagQrcode || "", "_blank");
                                setFlag(1);
                                if (paytime && setPayTime && flag === 0) {
                                    const newPayTime = (parseInt(paytime, 10) + (7 * 60 * 1000)).toString();
                                    setPayTime(newPayTime);
                                }
                            }}
                            className="bg-gradient-to-r from-orange-400 via-orange-500 to-orange-600 flex justify-center gap-1 text-white p-2 rounded-lg cursor-pointer"
                        >
                            <p className="text-md font-bold">{t('payment.open_truemoney')}</p>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col items-center gap-2">
                        <p className="text-sm text-orange-600">{t('payment.scan_qr_instruction')}</p>
                        <div style={{ position: "relative", width: 300, height: 300 }}>
                            {qrImageUrl ? (
                                <img src={qrImageUrl} alt="QR สำหรับชำระเงิน" width={300} height={300} style={{ width: 300, height: 300, borderRadius: 16, background: "#fff" }} draggable={false} />
                            ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center bg-white rounded-xl">
                                    <Loader className="w-8 h-8 text-gray-400 animate-spin mb-2" />
                                </div>
                            )}
                        </div>

                        <div className="flex flex-row gap-5">
                            <Button type="button" variant="outline" className="flex items-center gap-2" onClick={() => { DownloadQR(qrImageUrlPrint); }}>
                                <Download className="w-4 h-4" />{t('payment.download_image')}
                            </Button>

                            <Button type="button" variant="outline" className="flex items-center gap-2" onClick={() => { SaveQR(qrImageUrlPrint); }}>
                                <Save className="w-4 h-4" />{t('payment.save_share_qr')}
                            </Button>
                        </div>

                        <span className="text-sm text-gray-800 text-left">{t('payment.scan_or_save_hint')}</span>
                    </div>
                )}

                <div className="max-w-xs mx-auto gap-2 flex flex-col">
                    <div
                        onClick={async () => { router.back(); }}
                        className="bg-gradient-to-r from-red-500 via-red-600 to-red-700 flex justify-center gap-1 text-white p-2 rounded-lg cursor-pointer"
                    >
                        <p className="text-md font-bold">{t('payment.cancel_order')}</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
