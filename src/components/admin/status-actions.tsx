export function StatusActions({
  action,
  id,
  options,
  returnTo,
  buttonClassName = "h-8 rounded-lg border border-border px-2 text-xs font-medium text-primary hover:bg-muted",
}: {
  action: (formData: FormData) => Promise<void>;
  id: string;
  options: { value: string; label: string }[];
  returnTo?: string;
  buttonClassName?: string;
}) {
  if (options.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => (
        <form key={option.value} action={action}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value={option.value} />
          {returnTo ? <input type="hidden" name="returnTo" value={returnTo} /> : null}
          <button type="submit" className={buttonClassName}>
            {option.label}
          </button>
        </form>
      ))}
    </div>
  );
}
