// entry-lambda.ts: runs the API on AWS Lambda (behind a Function URL or
// API Gateway). Bundle with esbuild, for example:
//   npx esbuild api/src/entry-lambda.ts --bundle --platform=node --target=node22 --outfile=api/dist/index.mjs --format=esm
// then upload api/dist/index.mjs with handler "index.handler".
// Route /api/* from CloudFront to this function so it shares the site's domain.
import { handle, getConnInfo } from "@hono/aws-lambda";
import { createApp } from "./app.ts";

// The visitor IP comes from AWS's request context, not from headers.
export const handler = handle(createApp({ clientIp: (c) => getConnInfo(c).remote.address }));
