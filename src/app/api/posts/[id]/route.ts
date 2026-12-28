import { connection } from "next/server";
import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { commentsService } from "@/server/modules/comments/comments.service";
import { postsService } from "@/server/modules/posts/posts.service";

type ParamsContext = { params: Promise<{ id: string }> };

const handleGet = createRouteHandler<ParamsContext>(
  async (_request: NextRequest, context) => {
    const { id } = await context.params;
    const [post, commentsResult] = await Promise.all([
      postsService.getPostById(id),
      commentsService.listCommentsByPost(
        id,
        { page: 1, pageSize: 20 },
        { skipPostCheck: true }
      ),
    ]);
    return apiOk({ post, comments: commentsResult.items }, 200, {
      ...commentsResult.meta,
    });
  }
);

export async function GET(request: NextRequest, context: ParamsContext) {
  await connection();
  return handleGet(request, context);
}
