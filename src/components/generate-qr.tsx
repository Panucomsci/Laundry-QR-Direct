import { Rate, Device, PriceList } from "@/service/api/useProgram";
import QRCode from "qrcode";
import { useCallback } from "react";
import { toast } from "sonner";

export const GenerateQR = async (
    text: string,
    logoUrl: string,
    device: Device,
    program: Rate,
    priceList?: PriceList,
    locale: "th" | "en" = "th"
) => {
    const width = 600;
    const height = 850;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#133fb9ff");
    gradient.addColorStop(0.25, "#ffffff");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "#1E3A8A";
    ctx.beginPath();
    ctx.roundRect(50, 40, width - 100, 120, 20);
    ctx.fill();

    await document.fonts.load("600 28px SukhumvitSet");
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 28px SukhumvitSet";
    ctx.fillText(device.stationProfile?.name || "-", 80, 110);

    const cardX = 50;
    const cardY = 180;
    const cardW = width - 100;
    const cardH = height - 240;
    const radius = 20;
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(0,0,0,0.15)";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, radius);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#000";
    ctx.font = "bold 22px SukhumvitSet";
    ctx.fillText("รายละเอียดการชำระเงิน", cardX + 30, cardY + 50);

    ctx.font = "400 18px SukhumvitSet";
    let y = cardY + 100;
    const lineGap = 35;

    ctx.fillText(`เครื่อง: ${device.devName}`, cardX + 30, y);
    y += lineGap;
    ctx.fillText(
        `โปรแกรม: ${locale === "th" ? program.programName : program.programNameEn}`,
        cardX + 30,
        y
    );
    y += lineGap;
    if (priceList?.time) {
        ctx.fillText(`เวลา: ${priceList.time} นาที`, cardX + 30, y);
        y += lineGap;
    }

    ctx.font = "bold 22px SukhumvitSet";
    ctx.fillText(
        `ราคา: ${priceList ? priceList.priceCurrent : program.priceCurrent} ${device.stationProfile?.currency || "บาท"}`,
        cardX + 30,
        y
    );

    const qrCanvas = document.createElement("canvas");
    await QRCode.toCanvas(qrCanvas, text, {
        width: 360,
        margin: 0,
        errorCorrectionLevel: "H",
        color: { dark: "#000000", light: "#ffffff" },
    });

    const qrX = width / 2 - 180;
    const qrY = cardY + 230;
    ctx.drawImage(qrCanvas, qrX, qrY, 360, 360);

    const logo = new Image();
    logo.crossOrigin = "anonymous";
    logo.src = logoUrl;
    await new Promise((resolve, reject) => {
        logo.onload = resolve;
        logo.onerror = reject;
    });

    const logoSize = 80;
    const lx = width / 2 - logoSize / 2;
    const ly = qrY + 180 - logoSize / 2;

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(width / 2, qrY + 180, logoSize / 2 + 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(logo, lx, ly, logoSize, logoSize);

    return canvas.toDataURL("image/png");
};

export const GenerateQRLogo = () => {
    return useCallback(async (qr: string, logoUrl: string) => {
        const canvas = document.createElement("canvas");
        await QRCode.toCanvas(canvas, qr, {
            width: 600,
            margin: 2,
            errorCorrectionLevel: "H",
            color: { dark: "#000000", light: "#ffffff" },
        });

        const ctx = canvas.getContext("2d");
        if (ctx) {
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = "high";

            const logo = new Image();
            logo.crossOrigin = "anonymous";
            logo.decoding = "async";
            logo.src = logoUrl;

            await new Promise((resolve, reject) => {
                logo.onload = resolve;
                logo.onerror = reject;
            });

            const maxLogoRatio = 0.20;
            const maxLogoSize = canvas.width * maxLogoRatio;

            const logoWidth = Math.min(logo.width, maxLogoSize);
            const logoHeight = (logo.height / logo.width) * logoWidth;

            const x = (canvas.width - logoWidth) / 2;
            const y = (canvas.height - logoHeight) / 2;

            const centerX = canvas.width / 2;
            const centerY = canvas.height / 2;
            const radius = Math.max(logoWidth, logoHeight) / 2 + 12;

            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
            ctx.fill();

            ctx.drawImage(logo, x, y, logoWidth, logoHeight);
        }

        return canvas.toDataURL("image/png");
    }, []);
};

export const SaveQR = async (qrSave: string | null) => {
    if (!qrSave) return;

    try {
        const blob = await (await fetch(qrSave)).blob();
        const file = new File([blob], "Speed-Queen.png", { type: "image/png" });

        if (navigator.canShare?.({ files: [file] })) {
            await navigator.share({
                files: [file],
                title: "QR สำหรับชำระเงิน",
                text: "สแกนเพื่อชำระเงินผ่านแอพธนาคารของคุณ",
            });
            return;
        }

        if ("showSaveFilePicker" in window) {
            const handle = await (window as any).showSaveFilePicker({
                suggestedName: "Speed-Queen.png",
                types: [
                    {
                        description: "PNG Image",
                        accept: { "image/png": [".png"] },
                    },
                ],
            });
            const writable = await handle.createWritable();
            await writable.write(blob);
            await writable.close();
            toast.success("บันทึก QR ลงเครื่องสำเร็จแล้ว!");
            return;
        }
    } catch (err) {
        console.error("Save/share error:", err);
    }
};

export const DownloadQR = async (qrSave: string | null) => {
    if (!qrSave) return;

    try {
        const blob = await (await fetch(qrSave)).blob();
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = blobUrl;
        link.download = "Speed-Queen.png";
        link.click();
        URL.revokeObjectURL(blobUrl);

    } catch (err) {
        console.error("Save/share error:", err);
    }
};