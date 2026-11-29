"use client";

import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { use, useEffect, useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { Rate, PriceList, useProgram } from "@/service/api/useProgram";
import { resetStore } from "@/util/resetStore";
import { useTranslation } from "@/lib/useTranslation";
import { Header } from "@/components/header";

export default function MachinePage({ params }: { params: Promise<{ id: string }> }) {
  const { t } = useTranslation();

  const hydrated = useAppStore((s) => s._hydrated);
  const device = useAppStore((s) => s.device);
  const setDevice = useAppStore((s) => s.setDevice);
  const topup = useAppStore((s) => s.topup);
  const setTopup = useAppStore((s) => s.setTopup);
  const setPriceList = useAppStore((s) => s.setPriceList);
  const setProgram = useAppStore((s) => s.setProgram);
  const setModifierId = useAppStore((s) => s.setModifierId);

  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();

  const { data, isLoading, isError, error } = useProgram(id);
  const [dataRate, setDataRate] = useState<Rate | null>(null);
  const [selectedProgram, setSelectedProgram] = useState<{ program: any | null; priceList: PriceList[] | null; }>({ program: null, priceList: null });

  const NextPage = async (priceList?: any) => {
    if (priceList) setPriceList(priceList);
    router.push(`/speed-queen/${id}/select`);
  };

  useEffect(() => {
    if (!data) return;

    const init = () => {
      resetStore();

      setDevice(data.device);
      setProgram(data.rate);
      setTopup(data.topup);
      setModifierId(data?.modifierId ?? 0);

      const isWash =
        data.device.devTypeDesc.includes("ซัก") ||
        data.device.devTypeDesc.includes("wash");

      if (isWash) {
        router.push(`/speed-queen/${id}/select`);
        return;
      }

      setDataRate(data.rate);
    };

    init();
  }, [data]);

  if (isLoading || !hydrated)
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

  if (isError)
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-5 px-5">
        <img
          src="/images/ic_payqr.svg"
          alt="logo"
          width={300}
          height={300}
          draggable={false}
        />
        <p className="text-gray-700 font-bold flex items-center gap-2">{error.message}</p>
      </div>
    );

  if (!device) return;

  return (
    <div className="p-4 space-y-2 max-w-md mx-auto relative">
      <Header device={device} />

      <h1 className="text-lg font-bold flex flex-row items-center gap-2">
        {selectedProgram.priceList && (
          <button
            onClick={() =>
              setSelectedProgram({ program: null, priceList: null })
            }
            className="text-center text-blue-700"
          >
            ←
          </button>
        )}
        {selectedProgram.priceList
          ? t('machine.selectProgram')
          : t('machine.selectProgram')}
      </h1>

      <div className="grid grid-cols-2 gap-5 max-w-max mx-auto">
        {dataRate?.priceList &&
          dataRate?.priceList.map((priceList, i) => (
            <div
              key={i}
              className="flex flex-col items-center rounded-lg px-8 py-2 bg-white shadow-lg hover:bg-gray-100 cursor-pointer"
              onClick={() => NextPage(priceList)}
            >
              <span className="text-sm font-bold">
                {priceList.time} {t('machine.minutes')}
              </span>
              <div className="relative inline-block">
                <img src="/images/ic_time.png" alt={`${priceList.time} min`} className="w-20 h-20 object-contain" draggable={false} />
                <span className="absolute inset-0 top-[-2px] flex items-center justify-center tracking-tighter text-3xl font-black text-[#9856BD]" style={{ WebkitTextStroke: '1px #A9D3D9' }} draggable={false}>
                  {priceList.time}
                </span>
              </div>
              <span className="text-xl font-bold text-black">
                {priceList.priceCurrent} {device?.stationProfile?.currency}
              </span>
            </div>
          ))}
      </div>
    </div>
  );
}
