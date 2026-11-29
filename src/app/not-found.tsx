"use client";

import { useTranslation } from "@/lib/useTranslation";
import { AlertTriangle } from "lucide-react";

export default function NotFoundPage() {
    const { t } = useTranslation();

    return (
        <main className="flex flex-col items-center justify-center min-h-screen px-4 text-center">
            <AlertTriangle className="w-16 h-16 text-red-600 mb-4" />
            <p className="text-lg mb-6">{t('global.notfound')}</p>
        </main>
    );
}