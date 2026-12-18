import React, { useState, useEffect } from 'react';
import {
  X,
  Copy,
  Check,
  Play,
  Plug,
  Terminal,
  RefreshCw,
} from 'lucide-react';

interface McpToolDef {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

interface McpActivityItem {
  id: string;
  timestamp: string;
  method: string;
  tool?: string;
  status: 'ok' | 'error';
  summary: string;
}

interface McpModalProps {
  open: boolean;
  sseConnected: boolean;
  onClose: () => void;
}

const QUICK_TOOL_PRESETS: Array<{
  label: string;
  tool: string;
  args: Record<string, unknown>;
}> = [
  {
    label: 'Inspect Scene JSON',
    tool: 'get_scene_info',
    args: {},
  },
  {
    label: 'Spawn Gold Torus Knot',
    tool: 'add_mesh',
    args: {
      type: 'torus_knot',
      name: 'AI_Knot',
      position: [2.4, 1.4, 0],
      color: '#F3B643',
    },
  },
  {
    label: 'Add 3D Text "AI"',
    tool: 'add_mesh',
    args: {
      type: 'text3d',
      name: 'AI_Title',
      position: [0, 2.7, -0.5],
      color: '#4772B3',
      text: 'AI MCP',
    },
  },
  {
    label: 'Load Suzanne Showcase',
    tool: 'load_preset_scene',
    args: { preset: 'SUZANNE_SHOWCASE' },
  },
  {
    label: 'Add Wave Modifier',
    tool: 'add_modifier',
    args: { target: 'Cube', type: 'WAVE', strength: 0.25 },
  },
  {
    label: 'Switch to Sculpting',
    tool: 'switch_workspace',
    args: { workspace: 'Sculpting', interactionMode: 'SCULPT' },
  },
  {
    label: 'Render Camera (F12)',
    tool: 'render_viewport',
    args: { openModal: true },
  },
];

export const McpModal: React.FC<McpModalProps> = ({
  open,
  sseConnected,
  onClose,
}) => {
  const [tools, setTools] = useState<McpToolDef[]>([]);
  const [activity, setActivity] = useState<McpActivityItem[]>([]);
  const [connectedViewports, setConnectedViewports] = useState(0);
  const [authRequired, setAuthRequired] = useState(false);

  const [configTab, setConfigTab] = useState<'CLAUDE' | 'CURSOR' | 'CURL'>('CLAUDE');
  const [copied, setCopied] = useState<string | null>(null);
  const [selectedTool, setSelectedTool] = useState('add_mesh');
  const [argsJson, setArgsJson] = useState(
    JSON.stringify(
      {
        type: 'monkey',
        name: 'AI_Suzanne',
        position: [2.5, 1.4, 0],
        color: '#E87D0D',
      },
      null,
      2
    )
  );
  const [rpcResult, setRpcResult] = useState<string>('');
  const [running, setRunning] = useState(false);

  const endpointUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/mcp` : 'http://localhost:3000/mcp';

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/mcp/status');
      if (res.ok) {
        const data = await res.json();
        setTools(data.tools ?? []);
        setActivity(data.activity ?? []);
        setConnectedViewports(data.connectedViewports ?? 0);
        setAuthRequired(Boolean(data.authRequired));
      }
    } catch {
      // ignore offline probe error
    }
  };

  useEffect(() => {
    if (!open) return;
    fetchStatus();
    const t = window.setInterval(fetchStatus, 3000);
    return () => clearInterval(t);
  }, [open]);

  if (!open) return null;

  const snippet =
    configTab === 'CLAUDE'
      ? JSON.stringify(
          {
            mcpServers: {
              'blender-mobile': {
                command: 'npx',
                args: ['-y', 'mcp-remote', endpointUrl],
              },
            },
          },
          null,
          2
        )
      : configTab === 'CURSOR'
      ? JSON.stringify(
          {
            mcpServers: {
              'blender-mobile': {
                url: endpointUrl,
              },
            },
          },
          null,
          2
        )
      : `curl -X POST "${endpointUrl}" \\
  -H "Content-Type: application/json" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"${selectedTool}","arguments":${argsJson.replace(/\s+/g, ' ')}}}'`;

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(key);
    window.setTimeout(() => setCopied(null), 1600);
  };

  const executeMcpTest = async (tool = selectedTool, rawArgs = argsJson) => {
    setRunning(true);
    setRpcResult('');
    try {
      const parsedArgs = JSON.parse(rawArgs);
      const res = await fetch('/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: Date.now(),
          method: 'tools/call',
          params: {
            name: tool,
            arguments: parsedArgs,
          },
        }),
      });
      const json = await res.json();
      setRpcResult(JSON.stringify(json, null, 2));
      fetchStatus();
    } catch (err) {
      setRpcResult(
        JSON.stringify(
          { error: err instanceof Error ? err.message : 'Invalid JSON or RPC error' },
          null,
          2
        )
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Blender Mobile MCP Server"
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl bg-[#252525] border border-[#111111] rounded-[6px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-[12px]">
        {/* Modal Header */}
        <div className="h-[38px] px-3 bg-[#1D1D1D] border-b border-[#111111] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Plug className="w-4 h-4 text-[#E87D0D] shrink-0" />
            <span className="font-semibold text-[#F0F0F0] truncate">
              Blender Mobile MCP Bridge
            </span>
            <span className="flex items-center gap-1.5 text-[11px] text-[#B8B8B8] whitespace-nowrap">
              {sseConnected && (
                <span
                  className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                  aria-hidden="true"
                />
              )}
              <span>
                {sseConnected ? 'Viewport Bridge Live' : 'Connecting...'} ·{' '}
                {connectedViewports} active
              </span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={fetchStatus}
              aria-label="Refresh MCP Status"
              className="p-1.5 rounded hover:bg-[#343434] text-[#CCCCCC]"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close MCP Bridge"
              className="p-1.5 rounded hover:bg-[#343434] text-[#CCCCCC]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* Left: Connection Endpoint + Client Configs */}
          <div className="space-y-3">
            <div className="bg-[#2D2D2D] border border-[#1B1B1B] rounded-[5px] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#E8E8E8]">
                  MCP Server Endpoint (JSON-RPC 2.0 + SSE)
                </span>
                <span className="text-[10px] font-mono text-[#9A9A9A]">
                  {authRequired ? 'Bearer Auth On' : 'Open Local Bridge'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  readOnly
                  aria-label="MCP Endpoint URL"
                  value={endpointUrl}
                  className="flex-1 h-[28px] bg-[#181818] border border-[#3B3B3B] rounded-[3px] px-2 font-mono text-[11px] text-[#70A3F3] outline-none"
                />
                <button
                  type="button"
                  onClick={() => copyText('url', endpointUrl)}
                  className="h-[28px] px-2.5 rounded-[3px] bg-[#3A3A3A] hover:bg-[#4772B3] text-white flex items-center gap-1 text-[11px]"
                >
                  {copied === 'url' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>Copy</span>
                </button>
              </div>
              <p className="text-[11px] text-[#AFAFAF] leading-relaxed">
                Connect Claude Desktop, Cursor, Windsurf, Gemini CLI, or any Model Context
                Protocol client directly to manipulate the live 3D viewport in real time.
              </p>
            </div>

            {/* Client Config Snippets */}
            <div className="bg-[#2D2D2D] border border-[#1B1B1B] rounded-[5px] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 bg-[#1D1D1D] p-0.5 rounded-[4px] border border-[#383838]">
                  {(
                    [
                      ['CLAUDE', 'Claude Desktop'],
                      ['CURSOR', 'Cursor / Streamable'],
                      ['CURL', 'HTTP cURL'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setConfigTab(id)}
                      className={`px-2 py-1 rounded-[3px] text-[10px] font-medium transition-colors ${
                        configTab === id
                          ? 'bg-[#4772B3] text-white'
                          : 'text-[#B5B5B5] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => copyText('snippet', snippet)}
                  className="px-2 py-1 rounded-[3px] bg-[#3A3A3A] hover:bg-[#4772B3] text-white text-[10px] flex items-center gap-1"
                >
                  {copied === 'snippet' ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  <span>Copy Config</span>
                </button>
              </div>
              <pre className="p-2.5 bg-[#171717] border border-[#343434] rounded-[4px] font-mono text-[10px] text-[#D4D4D4] overflow-x-auto max-h-[150px]">
                {snippet}
              </pre>
            </div>

            {/* Registered MCP Tools */}
            <div className="bg-[#2D2D2D] border border-[#1B1B1B] rounded-[5px] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#E8E8E8]">
                  Exposed MCP Tools ({tools.length})
                </span>
                <span className="text-[10px] text-[#9A9A9A]">Click tool to load</span>
              </div>
              <div className="grid grid-cols-2 gap-1 max-h-[150px] overflow-y-auto pr-1">
                {tools.map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => {
                      setSelectedTool(t.name);
                      setArgsJson('{}');
                    }}
                    title={t.description}
                    className={`px-2 py-1.5 rounded-[3px] text-left font-mono text-[10px] truncate transition-colors ${
                      selectedTool === t.name
                        ? 'bg-[#4772B3] text-white'
                        : 'bg-[#202020] text-[#CCCCCC] hover:bg-[#383838]'
                    }`}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Live MCP Inspector & Test Runner + Activity Feed */}
          <div className="space-y-3">
            <div className="bg-[#2D2D2D] border border-[#1B1B1B] rounded-[5px] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#E8E8E8] flex items-center gap-1.5">
                  <Terminal className="w-3.5 h-3.5 text-[#E87D0D]" />
                  <span>Live MCP Tool Runner</span>
                </span>
                <button
                  type="button"
                  disabled={running}
                  onClick={() => executeMcpTest()}
                  className="px-2.5 py-1 rounded-[3px] bg-[#E87D0D] hover:bg-[#F28C22] text-white font-semibold text-[11px] flex items-center gap-1 disabled:opacity-50"
                >
                  <Play className="w-3 h-3" />
                  <span>{running ? 'Running...' : 'Execute /mcp'}</span>
                </button>
              </div>

              {/* Quick Presets */}
              <div className="flex flex-wrap gap-1">
                {QUICK_TOOL_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      const json = JSON.stringify(preset.args, null, 2);
                      setSelectedTool(preset.tool);
                      setArgsJson(json);
                      executeMcpTest(preset.tool, json);
                    }}
                    className="px-2 py-1 rounded-[3px] bg-[#202020] hover:bg-[#3C3C3C] border border-[#383838] text-[#DFDFDF] text-[10px]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-[75px_1fr] items-center gap-2">
                <span className="text-[#B8B8B8] text-right text-[11px]">Tool</span>
                <input
                  type="text"
                  aria-label="MCP Tool Name"
                  value={selectedTool}
                  onChange={(e) => setSelectedTool(e.target.value)}
                  className="h-[24px] bg-[#181818] border border-[#3A3A3A] rounded-[3px] px-2 font-mono text-[11px] text-[#F0F0F0] outline-none"
                />
              </div>

              <textarea
                aria-label="MCP Tool Arguments JSON"
                value={argsJson}
                onChange={(e) => setArgsJson(e.target.value)}
                rows={4}
                className="w-full bg-[#171717] border border-[#3A3A3A] rounded-[4px] p-2 font-mono text-[10px] text-[#E6E6E6] outline-none resize-y"
              />

              {rpcResult && (
                <pre className="p-2 bg-[#141414] border border-[#343434] rounded-[4px] font-mono text-[10px] text-[#9EE493] max-h-[120px] overflow-auto">
                  {rpcResult}
                </pre>
              )}
            </div>

            {/* Recent Activity Log */}
            <div className="bg-[#2D2D2D] border border-[#1B1B1B] rounded-[5px] p-3 space-y-1.5">
              <div className="font-semibold text-[#E8E8E8]">
                Recent MCP Calls ({activity.length})
              </div>
              <div className="max-h-[120px] overflow-y-auto space-y-1">
                {activity.length === 0 ? (
                  <div className="text-[11px] text-[#8E8E8E] py-2">
                    No MCP calls yet. Connect an AI client or click a Quick Action above.
                  </div>
                ) : (
                  activity.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#202020] text-[10px]"
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <span
                          className={`font-mono ${
                            item.status === 'ok' ? 'text-[#73C991]' : 'text-[#E86B6B]'
                          }`}
                        >
                          {item.tool ?? item.method}
                        </span>
                        <span className="text-[#AAAAAA] truncate">{item.summary}</span>
                      </div>
                      <span className="font-mono text-[#777777] shrink-0">
                        {item.timestamp.slice(11, 19)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
