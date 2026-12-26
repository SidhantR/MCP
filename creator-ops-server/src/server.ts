import {McpServer} from '@modelcontextprotocol/server'
import {z} from 'zod'
import { categories, difficulties } from './data.ts';

import {
  findIdeas,
  findLaunchBrief,
  editorialGuidelines
} from "./data.ts";

//The MCP client will use this URI to request the document
// Unique address of the document
const editorialGuidelinesUri = "creatorops://guidelines/editorial";


function result(data: Record<string, unknown>) {
  return {
    structuredContent: data,
    content: [{ type: "text" as const, text: JSON.stringify(data) }],
  };
}

export function createCreatorOpsServer() {
  const server = new McpServer({ 
    name: "creatorops", 
    version: "0.1.0" 
	});

  // server.registerTool(
	// 	'greet', 
	// 	{
	// 		description: "Greet Someone by Name",
	// 		inputSchema: z.object({ name: z.string().trim().min(1)}),
	// 	},
	// 	({name}) => ({
	// 		content: [{ type: "text", text: `Hello, ${name}` }],
	// 	})
	// )

  server.registerTool(
    'list_content_ideas', 
    {
      description: 'List video ideas and their IDs',
      inputSchema: z.object({
          category: z.enum(categories).optional().describe("Topic Category"),
          maxDifficulty: z
            .enum(difficulties)
            .optional()
            .describe("Highest diffculty level to include"),
      })
    }, 
    ({ category, maxDifficulty }) =>
      //filtering based on category and difficulty
      result({ ideas: findIdeas(category, maxDifficulty) }),

  )

  server.registerTool('get_launch_brief', {
    description: 'Get recording hours',
    inputSchema: z.object({
      ideaId: z.string().trim().min(1).describe('Id from list_content_ideas'),
      availableDays: z.number().int().min(1).max(30).optional().describe("Days for prep and recording.")
    })
  }, ({ideaId, availableDays}) => {
      const brief = findLaunchBrief(ideaId, availableDays);
        if (!brief) {
          return {
            isError: true,
            content: [{ type: "text", text: `Unknown idea id ${ideaId}` }],
          };
        }
        return result(brief);
  })

  server.registerResource(
    "editorial-guidelines",
    editorialGuidelinesUri,
    //This metadata helps the MCP client understand what the resource is before reading it.
    {
      title: "Creatorops editorial guidelines",
      description: "Channel rules for videos",
      mimeType: "text/markdown", // the format of the returned content.
    },
    // When the MCP client requests the resource, the server executes this callback and returns the resource contents.
    // Read Callback
    (uri) => ({
      contents: [
        { uri: uri.href, mimeType: "text/markdown", text: editorialGuidelines },
      ],
    }),
  );

  server.registerPrompt('plan_next_video', 
  {
    title: 'Plan next video',
    description: 'Recommend a video from backlog',
    // information the prompt needs from the user/client.
    argsSchema: z.object({
        focusArea: z.enum(categories).describe("Backend category"),
      }),
  }, 
  ({focusArea}) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Plan a video in the ${focusArea} category using ${editorialGuidelinesUri}.
Call list_content_ideas for ${focusArea}, pick one, and call get_launch_brief with its ID.
If the user gives a number of days, pass it as availableDays. Summarize the pick, recording hours, and prep assets.`,
          },
        },
      ]
  }))
	

	return server
}