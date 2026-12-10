import { createFileRoute } from "@tanstack/react-router";
import { AdminPage } from "../client/account/AdminPage.tsx";
export const Route = createFileRoute("/teams")({ component: AdminPage });
