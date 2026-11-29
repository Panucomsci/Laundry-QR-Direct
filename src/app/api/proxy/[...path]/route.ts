import { getClientIP, logError, logSuccess, safeLogBody } from "@/util/log";
import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";

const BACKEND_BASE_URL = process.env.PRODUCTION_API_URL || "https://api-speed-queen.yapinter.com";

const TIMEOUT_MS = 30000;
const MAX_BODY_SIZE = 1024 * 1024;
const MAX_QUERY_SIZE = 2048;
const PROXY_PREFIX = "/api/proxy/spq/";

type ProxyMethod = "GET" | "POST";

const ALLOWED_ROUTES: Array<{ method: ProxyMethod; pattern: RegExp }> = [
    { method: "GET", pattern: /^device\/v2\/scan-qr\/[a-zA-Z0-9_-]+$/ },
    { method: "GET", pattern: /^transaction\/[0-9]+$/ },
    { method: "POST", pattern: /^payment\/qrcode$/ },
    { method: "POST", pattern: /^payment\/check-truemoney$/ },
    { method: "POST", pattern: /^transaction\/update$/ },
];

function validatePath(path: string) {
    if (!path) return false;

    const decoded = decodeURIComponent(path);

    return (
        !decoded.includes("..") &&
        /^[a-zA-Z0-9/_-]+$/.test(decoded) &&
        decoded.length <= 300
    );
}

function isAllowedRoute(path: string, method: ProxyMethod) {
    return ALLOWED_ROUTES.some((route) => route.method === method && route.pattern.test(path));
}

function buildTargetUrl(req: NextRequest, method: ProxyMethod) {
    const url = req.nextUrl;
    if (!url.pathname.startsWith(PROXY_PREFIX) || url.search.length > MAX_QUERY_SIZE) {
        return null;
    }

    const path = url.pathname.slice(PROXY_PREFIX.length);

    if (!validatePath(path) || !isAllowedRoute(path, method)) return null;

    return new URL(path + url.search, BACKEND_BASE_URL).toString();
}

async function safeParseJson(response: Response) {
    const contentType = response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
        return null;
    }

    try {
        const clone = response.clone();
        const text = await clone.text();
        return text ? JSON.parse(text) : null;
    } catch {
        return null;
    }
}

async function handleRequest(req: NextRequest, method: ProxyMethod) {
    const start = Date.now();
    const requestId = randomUUID();
    const ip = getClientIP(req);

    let targetUrl = "UNKNOWN";
    let timeout: NodeJS.Timeout | undefined;

    try {
        if (!BACKEND_BASE_URL) throw new Error("Missing PRODUCTION_API_URL");

        const builtUrl = buildTargetUrl(req, method);
        if (!builtUrl) {
            return NextResponse.json({ error: "Invalid path" }, { status: 400 });
        }

        targetUrl = builtUrl;

        // -------- BODY --------
        let body: string | undefined;
        let parsedBody: any;

        if (["POST"].includes(method)) {
            const raw = await req.text();

            if (raw.length > MAX_BODY_SIZE) {
                return NextResponse.json({ error: "Payload too large" }, { status: 413 });
            }

            body = raw;

            try {
                parsedBody = raw ? JSON.parse(raw) : undefined;
            } catch {
                return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
            }
        }

        // -------- TIMEOUT --------
        const controller = new AbortController();
        timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

        // -------- HEADERS --------
        const headers = new Headers();

        const auth = req.headers.get("authorization");
        if (auth) headers.set("authorization", auth);

        headers.set("x-request-id", requestId);

        if (body) {
            headers.set("Content-Type", "application/json");
        }

        // -------- FETCH --------
        const response = await fetch(targetUrl, {
            method,
            headers,
            body,
            signal: controller.signal,
            cache: "no-store",
        });

        clearTimeout(timeout);

        const duration = Date.now() - start;

        // -------- SAFE LOG --------
        const data = await safeParseJson(response);

        const resultCode = data?.result_code ?? data?.resultCode;
        const isError = !response.ok || (resultCode && resultCode !== 200);

        const logPayload = {
            requestId,
            method,
            targetUrl,
            duration,
            ip,
            ...(parsedBody && { requestBody: safeLogBody(parsedBody) }),
        };

        if (isError) {
            logError({
                ...logPayload,
                error: `HTTP ${response.status} API:${resultCode ?? "-"}`,
            });
        } else {
            logSuccess({
                ...logPayload,
                status: response.status,
            });
        }

        // -------- FORWARD RESPONSE (สำคัญที่สุด) --------
        const forwardHeaders = new Headers();

        const contentType = response.headers.get("content-type");
        if (contentType) forwardHeaders.set("Content-Type", contentType);

        const disposition = response.headers.get("content-disposition");
        if (disposition) forwardHeaders.set("Content-Disposition", disposition);

        forwardHeaders.set("x-request-id", requestId);

        return new NextResponse(response.body, {
            status: response.status,
            headers: forwardHeaders,
        });
    } catch (error: any) {
        if (timeout) clearTimeout(timeout);

        const duration = Date.now() - start;

        if (error?.name === "AbortError") {
            return NextResponse.json(
                { error: "Request Timeout", requestId },
                { status: 408 }
            );
        }

        logError({
            requestId,
            method,
            targetUrl,
            duration,
            ip,
            error: error?.message,
        });

        return NextResponse.json(
            { error: "Internal Server Error", requestId },
            {
                status: 500,
                headers: { "x-request-id": requestId },
            }
        );
    }
}

// -------- METHODS --------
export const GET = (req: NextRequest) => handleRequest(req, "GET");
export const POST = (req: NextRequest) => handleRequest(req, "POST");
export const OPTIONS = () => new NextResponse(null, { status: 204 });
