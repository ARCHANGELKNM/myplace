import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function json(data, status = 200) {
  return NextResponse.json(data, { status });
}

export function errorResponse(status, message, details) {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status },
  );
}

/** Parse a JSON request body, returning { data } or { response } (400). */
export async function parseBody(request) {
  try {
    return { data: await request.json() };
  } catch {
    return { response: errorResponse(400, "Request body must be valid JSON") };
  }
}

/** Validate with a Zod schema, returning { data } or { response } (400). */
export function validate(schema, data) {
  const result = schema.safeParse(data);
  if (result.success) return { data: result.data };
  const details = result.error instanceof ZodError
    ? result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }))
    : [{ message: "Invalid request body" }];
  return { response: errorResponse(400, "Validation failed", details) };
}

/** Wrap a handler so unexpected errors become a clean 500 (logged server-side). */
export function handle(handler) {
  return async (...args) => {
    try {
      return await handler(...args);
    } catch (err) {
      console.error("[api]", err);
      return errorResponse(500, "Internal server error");
    }
  };
}
