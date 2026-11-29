import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { corsMiddleware } from "@/lib/cors";

export async function middleware(request: NextRequest) {
	const corsResponse = corsMiddleware(request);
	if (corsResponse?.status === 204) {
		return corsResponse;
	}

	return NextResponse.next();
}

export const config = {
	matcher: ["/((?!api|_next|.*\\.[^/]*$).*)"],
};
