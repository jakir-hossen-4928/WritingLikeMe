import { createFileRoute } from "@tanstack/react-router";
import { WritingWorkspace } from "../client/writer/WritingWorkspace.tsx";

export const Route = createFileRoute("/")({ component: WritingWorkspace });
