import { useEffect } from "react";

export function useBroadcastChannel(channelName: string, onMessage: (data: any) => void) {
    useEffect(() => {
        const channel = new BroadcastChannel(channelName);

        channel.onmessage = (event) => {
            onMessage(event.data);
        };

        return () => channel.close();
    }, [channelName, onMessage]);

    const sendMessage = (data: any) => {
        const channel = new BroadcastChannel(channelName);
        channel.postMessage(data);
    };

    return { sendMessage };
}