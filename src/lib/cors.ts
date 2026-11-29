import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const allowedOrigins = [
	"http://localhost:3000",
];

export function corsMiddleware(request: NextRequest) {
	const origin = request.headers.get("origin") || "";
	const isAllowedOrigin = allowedOrigins.includes(origin);

	if (request.method === "OPTIONS") {
		if (!isAllowedOrigin) {
			return new NextResponse(null, { status: 403 });
		}

		return new NextResponse(null, {
			status: 204,
			headers: {
				"Access-Control-Allow-Origin": origin,
				"Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS, PATCH",
				"Access-Control-Allow-Headers": "Content-Type, Authorization",
				"Access-Control-Max-Age": "86400",
			},
		});
	}

	const response = NextResponse.next();

	if (isAllowedOrigin) response.headers.set("Access-Control-Allow-Origin", origin);
	if (isAllowedOrigin) {
		response.headers.set("Access-Control-Allow-Credentials", "true");
		response.headers.set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS, PATCH");
		response.headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
	}

	return response;
}
