export function GoogleSignInButton({
	label,
	disabled = false,
	onClick,
}: {
	label: string;
	disabled?: boolean;
	onClick?: () => void;
}) {
	return (
		<button type="button" className="google-signin" disabled={disabled} onClick={onClick}>
			<img src="/google-g.svg" width={18} height={18} alt="" />
			{label}
		</button>
	);
}
