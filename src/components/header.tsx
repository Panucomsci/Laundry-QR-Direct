"use client";

import { useLocaleContext } from '@/lib/LocaleProvider';
import { useTranslation } from '@/lib/useTranslation';
import { Device } from '@/service/api/useProgram';
import { MapPin } from 'lucide-react';
import Image from 'next/image';

interface HeaderProps {
    device: Device;
}

export function Header({ device }: HeaderProps) {
    const { t } = useTranslation();
    const { locale, setLocale } = useLocaleContext();

    return (
        <div className="rounded-2xl bg-blue-800 text-white shadow-lg flex flex-col">
            <div className="flex flex-row items-center p-2">
                <div className="w-full flex items-center gap-2 text-white font-semibold">
                    <MapPin className="w-6 h-6 text-white" />
                    <span className="text-md">{device.stationProfile?.name || "-"}</span>
                </div>
                <button className="flex flex-col items-end justify-center" onClick={() => setLocale(locale === "th" ? "en" : "th")}  >
                    <span className="text-3xl">{locale === "th" ? "🇹🇭" : "🇬🇧"}</span>
                    <span className="text-[12px]">{t('global.language')}</span>
                </button>
            </div>
            <div className="bg-white rounded-xl p-3 flex items-center gap-2 shadow-lg">
                {(device.devTypeDesc.includes("ซัก") || device.devTypeDesc.includes("wash"))
                    ? <Image
                        src={"/images/ic_wash.png"}
                        alt="logo"
                        width={30}
                        height={30}
                        unoptimized
                        onDragStart={(e) => e.preventDefault()} />
                    : <Image
                        src={"/images/ic_dry.png"}
                        alt="logo"
                        width={30}
                        height={30}
                        unoptimized
                        onDragStart={(e) => e.preventDefault()} />
                }
                <span className="font-semibold text-md text-black">{device.devName || "-"}</span>
            </div>
        </div>
    );
}
