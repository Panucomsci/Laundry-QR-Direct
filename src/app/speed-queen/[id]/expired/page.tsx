"use client";

import { useTranslation } from "@/lib/useTranslation";
import { useAppStore } from "@/store/useAppStore";
import Image from "next/image";
import { useEffect } from "react";

export default function ExpiredPage() {
    const { t } = useTranslation();

    useEffect(() => {
        useAppStore.persist.clearStorage();
    }, []);

    return (
        <div className="flex flex-col items-center justify-center min-h-screen gap-5 px-5">
            <img
                src="/images/ic_payqr.svg"
                alt="logo"
                width={300}
                height={300}
                draggable={false}
            />
            <p className="text-gray-700 font-bold flex items-center gap-2">{t('global.expired')}</p>
        </div>
    );
}