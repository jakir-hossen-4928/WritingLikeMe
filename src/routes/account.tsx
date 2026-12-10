import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "../client/account/ProfilePage.tsx";

export const Route = createFileRoute("/account")({ component: ProfilePage });
