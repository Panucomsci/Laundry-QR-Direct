import { useAppStore } from "@/store/useAppStore";

export const resetStore = () => {
    if (typeof window !== "undefined") {
        useAppStore.persist.clearStorage();
    }

    useAppStore.setState({
        order: null,
        device: null,
        program: null,
        pricelist: null,
        paytime: null,
    });
};
