interface Option<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  name: string;
  legend: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
}

// ラジオボタンを隠して見た目だけ作る。矢印キーでの切り替えはブラウザ標準のまま使える。
// 選択中は背景・太字・枠で示し、色だけに頼らない（WCAG 1.4.1）
export function SegmentedControl<T extends string>({ name, legend, options, value, onChange }: SegmentedControlProps<T>) {
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{legend}</legend>
      <div className="grid gap-1 rounded-2xl bg-surface p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((option) => {
          const checked = option.value === value;
          return (
            <label key={option.value} className="block">
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="peer sr-only"
              />
              <span
                className={`flex min-h-11 items-center justify-center rounded-xl border-2 text-base transition-colors duration-200 active:scale-[0.97] peer-focus-visible:outline-4 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-700 dark:peer-focus-visible:outline-blue-300 ${
                  checked
                    ? "border-foreground bg-background font-bold"
                    : "border-transparent text-zinc-700 hover:bg-background/60 dark:text-zinc-300"
                }`}
              >
                {option.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
