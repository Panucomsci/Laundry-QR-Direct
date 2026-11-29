import { NextRequest } from "next/server";

/* ============================= */
/*           HELPERS             */
/* ============================= */

export function getClientIP(req: NextRequest) {
    return (
        req.headers.get("x-forwarded-for")?.split(",")[0] ||
        req.headers.get("x-real-ip") ||
        "unknown"
    );
}

export function getUserIdFromToken(req: NextRequest): string | null {
    try {
        const auth = req.headers.get("authorization");
        if (!auth?.startsWith("Bearer ")) return null;

        const token = auth.split(" ")[1];
        const payload = JSON.parse(
            Buffer.from(token.split(".")[1], "base64").toString()
        );

        return payload?.userId || payload?.sub || null;
    } catch {
        return null;
    }
}

/* ============================= */
/*           LOGGING             */
/* ============================= */

export function logSuccess(data: any) {
    console.log(
        `[INFO] ${formatDateTime()} ` +
        `req=${data.requestId ?? "-"} ` +
        `${colorMethod(data.method)} ${data.targetUrl} ` +
        `${colorStatus(data.status)} ${data.duration}ms ` +
        `ip=${data.ip ?? "-"}`
    );

    printBodies(data);
}

export function logError(data: any) {
    console.error(
        `[ERROR] ${formatDateTime()} ` +
        `req=${data.requestId ?? "-"} ` +
        `${colorMethod(data.method)} ${data.targetUrl} ` +
        `${data.status ? colorStatus(data.status) + " " : ""}` +
        `${colors.red}${data.error ?? "-"}${colors.reset} ` +
        `${data.duration ?? 0}ms ` +
        `ip=${data.ip ?? "-"}`
    );

    printBodies(data);
}

function printBodies(data: any) {
    const reqBody = safeLogBody(data.requestBody);
    const resBody = safeLogBody(data.response);

    if (reqBody) {
        console.error(
            `${colors.orange}      REQUEST BODY: ${reqBody}${colors.reset}`
        );
    }

    if (resBody) {
        console.error(
            `${colors.green}      RESPONSE: ${resBody}${colors.reset}`
        );
    }
}

/* ============================= */
/*           FORMAT              */
/* ============================= */

const colors = {
    reset: "\x1b[0m",
    green: "\x1b[32m",
    yellow: "\x1b[33m",
    red: "\x1b[31m",
    cyan: "\x1b[36m",
    orange: "\x1b[38;5;208m",
};

function colorStatus(status: number) {
    if (status >= 500) return `${colors.red}${status}${colors.reset}`;
    if (status >= 400) return `${colors.yellow}${status}${colors.reset}`;
    return `${colors.green}${status}${colors.reset}`;
}

function colorMethod(method: string) {
    switch (method) {
        case "GET":
            return `${colors.cyan}${method}${colors.reset}`;
        case "POST":
            return `${colors.green}${method}${colors.reset}`;
        case "PUT":
            return `${colors.yellow}${method}${colors.reset}`;
        case "DELETE":
            return `${colors.red}${method}${colors.reset}`;
        default:
            return method;
    }
}

function formatDateTime() {
    const formatter = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Bangkok",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
    });

    return formatter.format(new Date()).replace(/\//g, "-").replace(",", "");
}

/* ============================= */
/*         SAFE BODY LOG         */
/* ============================= */

export function safeLogBody(body: any): string | null {
    if (!body) return null;

    let obj: any = body;

    if (typeof body === "string") {
        try {
            obj = JSON.parse(body);
        } catch {
            return cleanWhitespace(body);
        }
    }

    const masked = deepMask(obj);

    try {
        const stringified = JSON.stringify(masked);
        return stringified
    } catch {
        return String(masked);
    }
}

/* ============================= */
/*           UTILITIES           */
/* ============================= */

function cleanWhitespace(str: string) {
    return str.replace(/\s+/g, " ");
}

function deepMask(obj: any): any {
    const sensitiveFields = [
        "tagQrcode",
        "password",
        "token",
        "accessToken",
        "refreshToken",
        "authorization",
    ];

    const piiFullMaskFields = [
        "devSerialNo",
        "devTypeImages",
        "image",
        "fullName",
        "firstName",
        "lastName",
        "address",
    ];

    const piiPartialMaskFields = [
        "reference",
        "partnerTxnUid",
        "tagRef1",
        "email",
        "phone",
        "username",
        "createdBy"
    ];

    if (Array.isArray(obj)) {
        return obj.map(deepMask);
    }

    if (obj && typeof obj === "object") {
        const clone: any = {};

        for (const key in obj) {
            const value = obj[key];

            if (sensitiveFields.includes(key)) {
                clone[key] = "██████████";
                continue;
            }

            if (piiFullMaskFields.includes(key)) {
                clone[key] = maskFull(key, value);
                continue;
            }

            if (piiPartialMaskFields.includes(key)) {
                clone[key] = maskPartial(key, value);
                continue;
            }

            clone[key] = deepMask(value);
        }

        return clone;
    }

    return obj;
}

function maskFull(key: string, value: any) {
    if (!value || typeof value !== "string") return value;

    if (key === "image" || key === "devTypeImages") {
        return "*".repeat(10);
    }

    return "*".repeat(value.length);
}


function maskPartial(type: string, value: any) {
    if (!value || typeof value !== "string") return value;

    switch (type) {
        case "email": {
            const [name, domain] = value.split("@");
            if (!domain) return "*".repeat(value.length);

            const visible = 1;
            const hiddenLength = Math.max(name.length - visible, 0);
            return (
                name.slice(0, visible) +
                "*".repeat(hiddenLength) +
                "@" +
                domain
            );
        }

        case "reference":
        case "partnerTxnUid":
        case "tagRef1":
        case "phone": {
            const start = 2;
            const end = 4;

            const hiddenLength = Math.max(
                value.length - start - end,
                0
            );

            return (
                value.slice(0, start) +
                "*".repeat(hiddenLength) +
                value.slice(-end)
            );
        }

        case "createBy":
        case "username": {
            const visible = 5;
            const hiddenLength = Math.max(
                value.length - visible,
                0
            );

            return (
                value.slice(0, visible) +
                "*".repeat(hiddenLength)
            );
        }

        default:
            return "*".repeat(value.length);
    }
}