import { randomUUID } from "node:crypto";
import { existsSync, readdirSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { RpcInput } from "@getpaseo/plugin";
import type { PluginHandlerContext } from "@getpaseo/plugin/server";
import { dropReviewFile } from "./review";
import {
  addTodoRpc,
  reviewAbortRpc,
  reviewContinueRpc,
  reviewDirsRpc,
  reviewSendRpc,
  reviewStartRpc,
  reviewVerdictRpc,
  createIssueRpc,
  fetchIssueRpc,
  reviewTemplateRpc,
  listIssuesRpc,
  listModelsRpc,
  listProjectsRpc,
  listProvidersRpc,
  listSkillsRpc,
  listTodosRpc,
  listWorkspacesRpc,
  removeTodoRpc,
  startTodoRpc,
  updateTodoRpc,
  listInitialPromptsRpc,
  type Todo,
  type TodoSource,
} from "../shared/todo";
import {
  findTodoByIssueRef,
  getTodo,
  listTodos,
  removeTodo,
  saveTodo,
} from "./store";
import { getPreferences, savePreferences } from "./preferences";
import { toPlacement, type PlacementInput } from "./placement";

export function handleListTodos() {
  return { todos: listTodos(), preferences: getPreferences() };
}

export function handleListSkills(): { skills: string[] } {
  const dirs = [
    join(homedir(), ".agents", "skills"),
    join(homedir(), ".claude", "skills"),
  ];
  const skillNames = new Set<string>();
  for (const dir of dirs) {
    if (!existsSync(dir)) continue;
    try {
      const names = readdirSync(dir);
      for (const name of names) {
        if (name.startsWith(".")) continue;
        try {
          const fullPath = join(dir, name);
          if (statSync(fullPath).isDirectory()) {
            skillNames.add(name);
          }
        } catch {
          // skip broken symlinks
        }
      }
    } catch {
      // ignore
    }
  }
  return { skills: Array.from(skillNames).sort((a, b) => a.localeCompare(b)) };
}

function defaultSource(source?: TodoSource): TodoSource {
  return source === "issue" ? "issue" : "todo";
}

export function handleAddTodo(input: RpcInput<typeof addTodoRpc>): {
  todo: Todo;
} {
  const now = new Date().toISOString();
  const source = defaultSource(input.source);
  const existing =
    source === "issue" && input.issueRef
      ? findTodoByIssueRef(input.issueRef)
      : undefined;
  if (existing) {
    const merged: Todo = {
      ...existing,
      title: input.title.trim() || existing.title,
      prompt: input.prompt ?? existing.prompt,
      issueUrl: input.issueUrl || existing.issueUrl,
      issueRef: input.issueRef || existing.issueRef,
    };
    return { todo: saveTodo(merged) };
  }
  const placement = toPlacement({
    projectId: input.projectId,
    projectName: input.projectName,
    projectPath: input.projectPath,
    isolation: input.isolation,
    workspaceId: input.workspaceId,
    workspaceName: input.workspaceName,
    cwd: input.cwd,
  });
  const todo: Todo = {
    id: randomUUID(),
    title: input.title.trim(),
    prompt: input.prompt ?? "",
    skills: input.skills ?? [],
    agents: input.agents?.length ? input.agents : [{ provider: "", model: "" }],
    source,
    issueRef: input.issueRef,
    issueUrl: input.issueUrl,
    ...placement,
    baseBranch: input.baseBranch?.trim() || undefined,
    newBranch: input.newBranch?.trim() || undefined,
    pinned: input.pinned,
    extraPrompt: input.extraPrompt?.trim() || undefined,
    committeeMode: input.committee,
    committeeMembers: input.committeeMembers,
    status: "pending",
    createdAt: now,
    // 入今日时刻跟创建时刻一起记：到下一个 12/0 点就从今日落回全部待办
    todayAt: now,
    initialPromptName: input.initialPromptName,
  };
  if (input.initialPromptName) {
    savePreferences({ lastInitialPromptName: input.initialPromptName });
  }
  if (input.committeeMembers !== undefined) {
    savePreferences({ lastCommitteeMembers: input.committeeMembers });
  }
  return { todo: saveTodo(todo) };
}

export function handleUpdateTodo(input: RpcInput<typeof updateTodoRpc>): {
  todo: Todo | null;
} {
  const existing = getTodo(input.id);
  if (!existing) return { todo: null };
  const next: Todo = { ...existing };
  const p = input.patch;
  if (p.title !== undefined) next.title = p.title.trim();
  if (p.prompt !== undefined) next.prompt = p.prompt;
  if (p.agents !== undefined) {
    next.agents = p.agents;
  }
  if (p.skills !== undefined) next.skills = p.skills;
  if (p.committee !== undefined) next.committeeMode = p.committee;
  if (p.committeeMembers !== undefined) {
    next.committeeMembers = p.committeeMembers;
    savePreferences({ lastCommitteeMembers: p.committeeMembers });
  }
  if (p.autoReview !== undefined) next.autoReview = p.autoReview;
  if (p.dispatchRounds !== undefined) next.dispatchRounds = p.dispatchRounds;
  if (p.manualRounds !== undefined) next.manualRounds = p.manualRounds;
  if (p.source !== undefined) next.source = defaultSource(p.source);
  if (p.issueRef !== undefined) next.issueRef = p.issueRef || undefined;
  if (p.issueUrl !== undefined) next.issueUrl = p.issueUrl || undefined;
  if (p.initialPromptName !== undefined) {
    next.initialPromptName = p.initialPromptName;
    if (p.initialPromptName) {
      savePreferences({ lastInitialPromptName: p.initialPromptName });
    }
  }

  const placementTouched =
    p.projectId !== undefined ||
    p.projectPath !== undefined ||
    p.projectName !== undefined ||
    p.workspaceId !== undefined ||
    p.workspaceName !== undefined ||
    p.cwd !== undefined ||
    p.isolation !== undefined;
  if (placementTouched) {
    const placement = toPlacement({
      projectId: p.projectId !== undefined ? p.projectId : next.projectId,
      projectName:
        p.projectName !== undefined ? p.projectName : next.projectName,
      projectPath:
        p.projectPath !== undefined ? p.projectPath : next.projectPath,
      workspaceId:
        p.workspaceId !== undefined ? p.workspaceId : next.workspaceId,
      workspaceName:
        p.workspaceName !== undefined ? p.workspaceName : next.workspaceName,
      cwd: p.cwd !== undefined ? p.cwd : next.cwd,
      isolation: p.isolation !== undefined ? p.isolation : next.isolation,
    });
    next.projectId = placement.projectId;
    next.projectName = placement.projectName;
    next.projectPath = placement.projectPath;
    next.isolation = placement.isolation;
    next.workspaceId = placement.workspaceId;
    next.workspaceName = placement.workspaceName;
    next.cwd = placement.cwd;
  }
  if (p.baseBranch !== undefined)
    next.baseBranch = p.baseBranch.trim() || undefined;
  if (p.newBranch !== undefined)
    next.newBranch = p.newBranch.trim() || undefined;
  if (p.pinned !== undefined) next.pinned = p.pinned;
  if (p.worktreeRepo !== undefined) next.worktreeRepo = p.worktreeRepo;
  if (p.nextNo !== undefined) next.nextNo = p.nextNo;
  if (p.extraPrompt !== undefined) next.extraPrompt = p.extraPrompt.trim() || undefined;
  if (p.branchTag !== undefined) next.branchTag = p.branchTag.trim() || undefined;
  if (p.todayAt !== undefined) next.todayAt = p.todayAt;
  if (p.status !== undefined) {
    if (existing.status === "review" && p.status !== "review") {
      // 从 review 出来（取消 Review）是纯挪栏还原：只换状态，不跑清痕迹/盖时间戳的流转分支
      next.status = p.status;
      next.preReviewStatus = undefined;
    } else if (p.status === "review" && existing.status !== "review") {
      // 进 review 记来路：取消 Review 时回去用它（done 走不到这，防类型兜个底）
      next.status = p.status;
      next.preReviewStatus =
        existing.status === "done" ? "pending" : existing.status;
    } else if (p.status === "running") {
      // 手动点成"进行中"、或点重连：开始时间只在本来没有的时候记一次，不覆盖已有的
      next.status = p.status;
      next.error = undefined;
      next.finishedAt = undefined;
      if (!next.startedAt) {
        next.startedAt = new Date().toISOString();
      }
    } else if (p.status === "pending") {
      next.status = p.status;
      next.startedAt = undefined;
      next.finishedAt = undefined;
      next.error = undefined;
      next.branchTag = undefined;
    } else if (p.status === "failed") {
      next.status = p.status;
      next.finishedAt = new Date().toISOString();
    } else {
      next.status = p.status;
    }
  }
  return { todo: saveTodo(next) };
}

export function handleRemoveTodo(input: RpcInput<typeof removeTodoRpc>) {
  dropReviewFile(input.id);
  return { ok: removeTodo(input.id) };
}

const AGY_MODELS = [
  { id: "gemini-3.8-flash-high", label: "Gemini 3.8 Flash (High)" },
  { id: "gemini-3.8-flash-medium", label: "Gemini 3.8 Flash (Medium)", isDefault: true },
  { id: "gemini-3.8-flash-low", label: "Gemini 3.8 Flash (Low)" },
  { id: "gemini-3.7-flash-high", label: "Gemini 3.7 Flash (High)" },
  { id: "gemini-3.7-flash-medium", label: "Gemini 3.7 Flash (Medium)" },
  { id: "gemini-3.7-flash-low", label: "Gemini 3.7 Flash (Low)" },
  { id: "gemini-3.6-flash-high", label: "Gemini 3.6 Flash (High)" },
  { id: "gemini-3.6-flash-medium", label: "Gemini 3.6 Flash (Medium)" },
  { id: "gemini-3.6-flash-low", label: "Gemini 3.6 Flash (Low)" },
  { id: "gemini-3.1-pro-high", label: "Gemini 3.1 Pro (High)" },
  { id: "gemini-3.1-pro-low", label: "Gemini 3.1 Pro (Low)" },
  { id: "claude-sonnet-4-6", label: "Claude Sonnet 4.6 (Thinking)" },
  { id: "claude-opus-4-6-thinking", label: "Claude Opus 4.6 (Thinking)" },
  { id: "gpt-oss-120b-medium", label: "GPT-OSS 120B (Medium)" },
];

export async function handleListProviders({ paseo }: PluginHandlerContext) {
  try {
    const res = await paseo.providers.listAvailable();
    const providers = (res.providers ?? [])
      .filter((p) => p.available)
      .map((p) => ({
        id: p.provider,
        available: p.available,
      }));
    if (!providers.some((p) => p.id === "antigravity cli")) {
      providers.push({ id: "antigravity cli", available: true });
    }
    return { providers };
  } catch {
    return { providers: [{ id: "antigravity cli", available: true }] };
  }
}

export async function handleListModels(
  input: RpcInput<typeof listModelsRpc>,
  { paseo }: PluginHandlerContext,
) {
  const provider = input.provider.toLowerCase();
  if (provider === "antigravity cli" || provider === "agy") {
    return { models: AGY_MODELS };
  }
  try {
    const res = await paseo.providers.listModels(input.provider);
    const models = (res.models ?? [])
      .filter((m) => m.isSelectable !== false)
      .map((m) => ({
        id: m.id,
        label: m.label || m.id,
        isDefault: m.isDefault,
      }));
    return { models };
  } catch {
    return { models: [] };
  }
}

export async function handleListWorkspaces({ paseo }: PluginHandlerContext) {
  try {
    const res = await paseo.workspaces.list();
    return {
      workspaces: (res.entries ?? []).map((w) => ({
        id: w.id,
        name: w.title || w.name,
        title: w.title ?? undefined,
        directory: w.workspaceDirectory ?? w.projectRootPath ?? undefined,
        projectId: w.projectId ?? undefined,
      })),
    };
  } catch {
    return { workspaces: [] };
  }
}

export async function handleListProjects({ paseo }: PluginHandlerContext) {
  try {
    const res = await paseo.projects.list();
    const projects = (res.projects ?? []).map((p) => ({
      id: p.projectId,
      name: p.projectDisplayName || p.projectRootPath,
      path: p.projectRootPath,
      kind: p.projectKind,
    }));
    return { projects };
  } catch {
    return { projects: [] };
  }
}

export {
  addTodoRpc,
  reviewAbortRpc,
  reviewContinueRpc,
  reviewDirsRpc,
  reviewSendRpc,
  reviewStartRpc,
  reviewVerdictRpc,
  createIssueRpc,
  fetchIssueRpc,
  reviewTemplateRpc,
  listInitialPromptsRpc,
  listIssuesRpc,
  listModelsRpc,
  listProjectsRpc,
  listProvidersRpc,
  listSkillsRpc,
  listTodosRpc,
  listWorkspacesRpc,
  removeTodoRpc,
  startTodoRpc,
  updateTodoRpc,
};
