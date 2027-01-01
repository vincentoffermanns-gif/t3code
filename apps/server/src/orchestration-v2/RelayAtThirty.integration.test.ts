import { assert, it } from "@effect/vitest";
import {
  CommandId,
  EventId,
  MessageId,
  ProjectId,
  ProviderTurnId,
  ThreadId,
} from "@t3tools/contracts/baseSchemas";
import { ProviderDriverKind, ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import { checkpointWorkspace } from "@t3tools/provider-testing/replayWorkspace";
import * as ConfigProvider from "effect/ConfigProvider";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";

import * as McpToolkitSupport from "../../testkit/McpToolkitSupport.ts";
import { messageUpdatedEvent, runEvent } from "../../testkit/PersistenceFixtures.ts";
import { ClaudeProviderCapabilities } from "./Adapters/ClaudeAdapter.ts";
import * as EffectWorker from "./EffectWorker.ts";
import * as EventSink from "./EventSink.ts";
import * as Orchestrator from "./Orchestrator.ts";
import * as ProviderAdapterRegistry from "./ProviderAdapterRegistry.ts";

it.effect("adds a bounded relay to the next Codex prompt in a fresh provider session", () => {
  const threadId = ThreadId.make("thread:relay-threshold");
  const instanceId = ProviderInstanceId.make("codex");
  const modelSelection = { instanceId, model: "test-sol" };
  return Effect.gen(function* () {
    const cwd = yield* checkpointWorkspace("relay-threshold");
    const turns: McpToolkitSupport.ScriptedStartedTurn[] = [];
    const layer = McpToolkitSupport.makeMcpTestBaseLayer({
      adapterRegistry: ProviderAdapterRegistry.layerFromAdapters([
        McpToolkitSupport.makeScriptedProviderAdapter({
          instanceId,
          driver: ProviderDriverKind.make("codex"),
          model: modelSelection.model,
          cwd,
          turns,
          capabilities: ClaudeProviderCapabilities,
        }),
      ]),
    });
    yield* Effect.gen(function* () {
      const orchestrator = yield* Orchestrator.OrchestratorV2;
      const worker = yield* EffectWorker.OrchestrationEffectWorkerV2;
      const sink = yield* EventSink.EventSinkV2;
      yield* orchestrator.dispatch({
        type: "thread.create",
        commandId: CommandId.make("create-relay-thread"),
        threadId,
        projectId: ProjectId.make("project:relay"),
        title: "Relay pilot",
        modelSelection,
        runtimeMode: "approval-required",
        interactionMode: "default",
        branch: null,
        worktreePath: cwd,
        createdBy: "user",
        creationSource: "web",
      });
      const send = (id: string, text: string) =>
        orchestrator.dispatch({
          type: "message.dispatch",
          commandId: CommandId.make(id),
          messageId: MessageId.make(id),
          threadId,
          text,
          attachments: [],
          modelSelection,
          dispatchMode: { type: "start_immediately" },
          createdBy: "user",
          creationSource: "web",
        });
      yield* send("first-relay-message", "Previous task marker");
      yield* worker.drain();
      const original = yield* orchestrator.getThreadProjection(threadId);
      const first = original.runs[0]!;
      const originalMessage = original.messages.find(
        (message) => message.id === first.userMessageId,
      )!;
      const now = yield* DateTime.now;
      yield* sink.write({
        events: [
          {
            id: EventId.make("relay-context-usage"),
            type: "provider-turn.updated",
            threadId,
            runId: first.id,
            occurredAt: now,
            payload: {
              id: ProviderTurnId.make(`provider-turn:${first.activeAttemptId}`),
              providerThreadId: first.providerThreadId!,
              nodeId: first.rootNodeId!,
              runAttemptId: first.activeAttemptId,
              nativeTurnRef: null,
              ordinal: 1,
              startedAt: first.startedAt,
              status: "completed",
              completedAt: now,
              tokenUsage: { usedTokens: 300, maxTokens: 1000, updatedAt: DateTime.formatIso(now) },
            },
          },
          messageUpdatedEvent("relay-last-answer", {
            ...originalMessage,
            id: MessageId.make("first-relay-answer"),
            role: "assistant",
            text: "A private reply is excluded.\n[RELAY_STATE]\nLast completed result\n[/RELAY_STATE]",
            createdAt: now,
            updatedAt: now,
          }),
          runEvent(
            "relay-first-run-completed",
            "run.updated",
            { ...first, status: "completed", completedAt: now },
            now,
          ),
        ],
      });
      yield* send("second-relay-message", "Next request");
      yield* worker.drain();
      const updated = yield* orchestrator.getThreadProjection(threadId);
      const next = updated.runs[1]!;
      assert.isTrue(next.freshContext);
      assert.include(next.relayNote, "Last completed result");
      assert.notEqual(next.providerThreadId, first.providerThreadId);
      assert.equal(updated.thread.worktreePath, cwd);
      assert.equal(
        updated.messages.find((message) => message.id === next.userMessageId)?.text,
        "Next request",
      );
      assert.include(turns[1]?.turn.message.text, "Last completed result");
      assert.notInclude(turns[1]?.turn.message.text, "Previous task marker");
      assert.notInclude(turns[1]?.turn.message.text, "A private reply");
      assert.include(turns[1]?.turn.message.text, "Next request");
    }).pipe(Effect.provide(layer));
  }).pipe(
    Effect.provideService(
      ConfigProvider.ConfigProvider,
      ConfigProvider.fromUnknown({ T3CODE_RELAY_30_THREAD: threadId }),
    ),
  );
});
