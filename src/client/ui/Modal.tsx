import { usePreferences } from "./Preferences.tsx";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useRef, type ReactNode } from "react";
export function Modal({
	open,
	onOpenChange,
	title,
	description,
	children,
	className = "",
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description: string;
	children: ReactNode;
	className?: string;
}) {
	const { locale } = usePreferences();
	const returnFocus = useRef<HTMLElement | null>(null);
	return (
		<Dialog.Root open={open} onOpenChange={onOpenChange}>
			<Dialog.Portal>
				<Dialog.Overlay className="modal-overlay" />
				<Dialog.Content
					onOpenAutoFocus={() => {
						returnFocus.current =
							document.activeElement instanceof HTMLElement ? document.activeElement : null;
					}}
					onCloseAutoFocus={(event) => {
						const previous = returnFocus.current;
						if (previous?.isConnected && previous.getClientRects().length) {
							event.preventDefault();
							previous.focus();
						}
					}}
					className={`modal-content ${className}`}
				>
					<header className="modal-header">
						<div>
							<Dialog.Title>{title}</Dialog.Title>
							<Dialog.Description>{description}</Dialog.Description>
						</div>
						<Dialog.Close
							className="icon-button"
							aria-label={locale === "ar" ? "أغلق النافذة" : "Close dialog"}
						>
							<X size={19} />
						</Dialog.Close>
					</header>
					{children}
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
