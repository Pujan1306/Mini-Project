import { verifyToken } from "@/lib/token";
import type { JWTPayload } from "@/types/types";

type AuthedHandler = (request: Request, payload: JWTPayload) => Promise<Response> | Response;

type Handler = (request: Request) => Promise<Response> | Response;

export const withAuth = (handler: AuthedHandler): Handler => {
  return async (request: Request) => {
    const authHeader = request.headers.get("authorization") || request.headers.get("Authorization");
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice("Bearer ".length) : null;

    if (!token) {
      return Response.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    try {
      const payload = verifyToken(token);
      return await handler(request, payload);
    } catch {
      return Response.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }
  };
};
