import * as Select from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import type { ReactNode } from "react";
import { usePreferences } from "./Preferences.tsx";

type Choice = { value: string; label: string; lang?: string };

export function SelectField({
	label,
	value,
	onChange,
	options,
	icon,
	disabled,
	compact = false,
}: {
	label: string;
	value: string;
	onChange: (value: string) => void;
	options: readonly Choice[];
	icon?: ReactNode;
	disabled?: boolean;
	compact?: boolean;
}) {
	const { locale } = usePreferences();
	const selected = options.find((choice) => choice.value === value);
	return (
		<Select.Root
			value={value}
			onValueChange={onChange}
			disabled={disabled}
			dir={locale === "ar" ? "rtl" : "ltr"}
		>
			<Select.Trigger
				className={compact ? "select-trigger select-trigger--compact" : "select-trigger"}
				aria-label={label}
				title={compact ? label : undefined}
			>
				{icon}
				<Select.Value>
					<span lang={selected?.lang}>{selected?.label}</span>
				</Select.Value>
				<Select.Icon asChild>
					<ChevronDown size={14} aria-hidden="true" />
				</Select.Icon>
			</Select.Trigger>
			<Select.Portal>
				<Select.Content
					className="select-menu"
					position="popper"
					sideOffset={6}
					align="start"
					collisionPadding={12}
				>
					<Select.ScrollUpButton className="select-scroll">
						<ChevronUp size={16} />
					</Select.ScrollUpButton>
					<Select.Viewport>
						{options.map((choice) => (
							<Select.Item
								value={choice.value}
								key={choice.value}
								className="select-item"
								textValue={choice.label}
							>
								<Select.ItemText>
									<span lang={choice.lang} dir="auto">
										{choice.label}
									</span>
								</Select.ItemText>
								<Select.ItemIndicator>
									<Check size={16} aria-hidden="true" />
								</Select.ItemIndicator>
							</Select.Item>
						))}
					</Select.Viewport>
					<Select.ScrollDownButton className="select-scroll">
						<ChevronDown size={16} />
					</Select.ScrollDownButton>
				</Select.Content>
			</Select.Portal>
		</Select.Root>
	);
}
