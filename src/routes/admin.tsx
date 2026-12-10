import { createFileRoute } from "@tanstack/react-router";
import { PlatformPage } from "../client/account/PlatformPage.tsx";

export const Route = createFileRoute("/admin")({ component: PlatformPage });
