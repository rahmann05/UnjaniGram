import type { NextRequest } from "next/server";
import { apiOk } from "@/server/http/api-response";
import { createRouteHandler } from "@/server/http/route-handler";
import { postsService } from "@/server/modules/posts/posts.service";
import { postInteractionBodySchema } from "@/shared/schemas/posts.schema";

type ParamsContext = { params: Promise<{ id: string }> };

export const POST = createRouteHandler<ParamsContext>(
  async (request: NextRequest, context) => {
    const { id } = await context.params;
    const body = postInteractionBodySchema.parse(await request.json());
    const result = await postsService.sharePost(id, body.actorId);
    return apiOk(result);
  }
);
