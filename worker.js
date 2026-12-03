
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

const services = [
  {
    id: "pan",
    name: "PAN Card Assistance",
    category: "Government Services",
    description: "PAN application guidance and document checklist."
  },
  {
    id: "online-form",
    name: "Online Form Assistance",
    category: "Digital Services",
    description: "Help with online application forms."
  },
  {
    id: "printing",
    name: "Print and Scan",
    category: "Document Services",
    description: "Document printing and scanning assistance."
  },
  {
    id: "graphic-design",
    name: "Graphic Design",
    category: "Creative Services",
    description: "Poster, banner, logo and document design."
  }
];

function createServer() {
  const server = new McpServer({
    name: "Smart Suvidha Kendra",
    version: "1.0.0"
  });

  server.registerTool(
    "search_services",
    {
      description: "Search Smart Suvidha digital services.",
      inputSchema: {
        query: z.string().optional()
      }
    },
    async ({ query }) => {
      const q = (query || "").toLowerCase();

      const results = services.filter(service =>
        `${service.name} ${service.category} ${service.description}`
          .toLowerCase().includes(q)
      );

      return {
        content: [{
          type: "text",
          text: JSON.stringify(results, null, 2)
        }]
      };
    }
  );

  server.registerTool(
    "get_service_details",
    {
      description: "Get details about a Smart Suvidha service.",
      inputSchema: {
        service_id: z.string()
      }
    },
    async ({ service_id }) => {
      const service = services.find(s => s.id === service_id);

      return {
        content: [{
          type: "text",
          text: service
            ? JSON.stringify(service, null, 2)
            : "Service not found."
        }]
      };
    }
  );

  server.registerTool(
    "get_document_checklist",
    {
      description: "Get a general document checklist for a service.",
      inputSchema: {
        service_id: z.string()
      }
    },
    async ({ service_id }) => {
      const checklists = {
        pan: [
          "Identity proof",
          "Address proof",
          "Date of birth proof",
          "Photograph, if required"
        ],
        "online-form": [
          "Relevant identity details",
          "Required educational documents",
          "Photograph and signature, if required"
        ]
      };

      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            service_id,
            checklist: checklists[service_id] ||
              ["Requirements depend on the specific service."]
          }, null, 2)
        }]
      };
    }
  );

  server.registerTool(
    "calculate_service_quote",
    {
      description: "Calculate an illustrative service estimate.",
      inputSchema: {
        items: z.array(z.object({
          name: z.string(),
          quantity: z.number().positive(),
          unit_price: z.number().nonnegative()
        }))
      }
    },
    async ({ items }) => {
      const total = items.reduce(
        (sum, item) => sum + item.quantity * item.unit_price,
        0
      );

      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            currency: "INR",
            items,
            estimated_total: Number(total.toFixed(2)),
            note: "Illustrative estimate, not an official government fee."
          }, null, 2)
        }]
      };
    }
  );

  return server;
}

const handler = createMcpHandler(createServer);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Muse verification challenge
    if (
      url.pathname ===
      "/.well-known/muse-challenge/c2975ec5257f66eeba1ef937d9eb21efe86ca45d354c86f083056c73452f2126"
    ) {
      return new Response(
        "muse-challenge=c2975ec5257f66eeba1ef937d9eb21efe86ca45d354c86f083056c73452f2126",
        {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8"
          }
        }
      );
    }

    if (url.pathname === "/health") {
      return Response.json({
        status: "healthy",
        connector: "Smart Suvidha Kendra",
        mcp_endpoint: "/mcp"
      });
    }

    if (url.pathname === "/") {
      return Response.json({
        name: "Smart Suvidha Kendra",
        status: "running",
        mcp_endpoint: "/mcp"
      });
    }

    if (url.pathname === "/mcp") {
      return handler(request, env, ctx);
    }

    return Response.json(
      { error: "Not found" },
      { status: 404 }
    );
  }
};
