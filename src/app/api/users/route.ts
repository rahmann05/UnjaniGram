import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { usersService } from "@/server/modules/users/users.service";
import {
  createUserBodySchema,
  listUsersQuerySchema,
} from "@/shared/schemas/users.schema";

const handleGet = createRouteHandler(async (request: NextRequest) => {
  const query = listUsersQuerySchema.parse(
    Object.fromEntries(request.nextUrl.searchParams.entries())
  );
  const result = await usersService.listUsers(query);
  return apiOk(result.items, 200, { ...result.meta });
});

export async function GET(request: NextRequest) {
  await connection();
  return handleGet(request, undefined);
}

export const POST = createRouteHandler(async (request: NextRequest) => {
  const body = createUserBodySchema.parse(await request.json());
  const created = await usersService.createUser(body);
  return apiOk(created, 201);
});
