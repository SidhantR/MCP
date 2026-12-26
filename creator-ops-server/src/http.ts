import {
  createMcpExpressApp,
  requireBearerAuth,
} from "@modelcontextprotocol/express";

// converts the MCP handler into a Node.js-compatible HTTP request handler
import { toNodeHandler } from "@modelcontextprotocol/node";

// processes the MCP communication
import { createMcpHandler } from "@modelcontextprotocol/server";
import { loadSigningKey, mcpEndpoint, readScope } from "./jwt.ts";
import { createCreatorOpsServer } from "./server.ts";
import { createJwtVerifier } from "./auth.ts";

const { hostname: host, port, pathname } = mcpEndpoint;

const app = createMcpExpressApp({ host });

const handleMcp = toNodeHandler(
  createMcpHandler(createCreatorOpsServer, {
    legacy: "stateless",
  }),
);

//Middleware that checks whether the request contains a valid Bearer token with the required permissions
const requireReadAccess = requireBearerAuth({
  verifier: createJwtVerifier(loadSigningKey()),

  expectedResource: mcpEndpoint,

  requiredScopes: [readScope],
});

app.all(pathname, requireReadAccess, (request, response) =>
  handleMcp(request, response, request.body),
);

app.listen(Number(port), host, (error) => {
  if (error) throw error;

  console.error(`CreatorOps HTTP: ${mcpEndpoint.href}`);
});
