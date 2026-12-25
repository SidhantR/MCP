import {McpServer} from '@modelcontextprotocol/server'
import {z} from 'zod'

export function createCreatorOpsServer() {
  const server = new McpServer({ 
    name: "creatorops", 
    version: "0.1.0" 
	});

	server.registerTool(
		'greet', 
		{
			description: "Greet Someone by Name",
			inputSchema: z.object({ name: z.string().trim().min(1)}),
		},
		({name}) => ({
			content: [{ type: "text", text: `Hello, ${name}` }],
		})
	)

	return server
}