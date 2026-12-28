import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { commentsService } from "@/server/modules/comments/comments.service";
import {
  createCommentBodySchema,
  listCommentsQuerySchema,
} from "@/shared/schemas/comments.schema";
import { objectIdStringSchema } from "@/shared/schemas/common.schema";

type ParamsContext = { params: Promise<{ id: string }> };

const handleGet = createRouteHandler<ParamsContext>(
  async (request: NextRequest, context) => {
    const { id } = await context.params;
    const postId = objectIdStringSchema.parse(id);
    const query = listCommentsQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams.entries())
    );
    const result = await commentsService.listCommentsByPost(postId, query);
    return apiOk(result.items, 200, { ...result.meta });
  }
);

export async function GET(request: NextRequest, context: ParamsContext) {
  await connection();
  return handleGet(request, context);
}

export const POST = createRouteHandler<ParamsContext>(
  async (request: NextRequest, context) => {
    const { id } = await context.params;
    const postId = objectIdStringSchema.parse(id);
    const body = createCommentBodySchema.parse(await request.json());
    const result = await commentsService.addComment(postId, body);
    return apiOk(result, 201);
  }
);
