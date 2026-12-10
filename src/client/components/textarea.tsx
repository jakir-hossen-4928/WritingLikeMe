import type { ComponentProps } from "react";

// Adapted from the shadcn/ui Textarea registry to use the workspace's shared tokens.
export function Textarea({ className = "", ...props }: ComponentProps<"textarea">) {
	return (
		<textarea data-slot="textarea" className={`editor w-full resize-y ${className}`} {...props} />
	);
}
