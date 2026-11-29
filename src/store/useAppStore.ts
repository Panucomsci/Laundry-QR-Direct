import { Payment } from "@/service/api/usePayment";
import { Rate, Device } from "@/service/api/useProgram";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

type TXStore = {
    order: Payment | null;
    setOrder: (order: Payment | null) => void;
    device: Device | null;
    setDevice: (device: Device | null) => void;
    modifierId: number | null;
    setModifierId: (modifierId: number | null) => void;
    program: Rate | null;
    setProgram: (program: Rate | null) => void;
    topup: boolean;
    setTopup: (topup: boolean) => void;
    pricelist: any;
    setPriceList: (pricelist: any) => void;
    paytime: string | null;
    setPayTime: (paytime: string | null) => void;
    _hydrated: boolean;
    setHydrated: () => void;
};

export const useAppStore = create<TXStore>()(
    persist(
        (set) => ({
            order: null,
            setOrder: (order) => set({ order }),
            device: null,
            setDevice: (device) => set({ device }),
            modifierId: null,
            setModifierId: (modifierId) => set({modifierId}),
            program: null,
            setProgram: (program) => set({ program }),
            topup: false,
            setTopup: (topup) => set({ topup }),
            pricelist: null,
            setPriceList: (pricelist) => set({ pricelist }),
            paytime: null,
            setPayTime: (paytime) => set({ paytime }),
            _hydrated: false,
            setHydrated: () => set({ _hydrated: true }),
        }),
        {
            name: "tx-store",
            storage: typeof window !== "undefined" ? createJSONStorage(() => localStorage) : undefined,
            skipHydration: false,
            onRehydrateStorage: () => (state) => {
                state?.setHydrated();
            },
        }
    )
);
