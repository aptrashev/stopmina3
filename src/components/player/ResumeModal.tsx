interface Props {
  slideLabel: string;
  onResume: () => void;
  onStartOver: () => void;
}

export function ResumeModal({ slideLabel, onResume, onStartOver }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      <div className="mx-4 w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <h2 className="mb-3 text-xl font-bold text-neutral-900">Продолжить обучение?</h2>
        <p className="mb-6 text-sm text-neutral-600">
          Мы сохранили твой прогресс. Ты остановился на слайде <b>{slideLabel}</b>.
          Продолжить с того места или начать заново?
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onResume}
            className="flex-1 rounded-xl bg-amber-500 px-4 py-3 font-semibold text-neutral-900 hover:bg-amber-400"
          >
            Продолжить
          </button>
          <button
            type="button"
            onClick={onStartOver}
            className="flex-1 rounded-xl bg-neutral-200 px-4 py-3 font-semibold text-neutral-800 hover:bg-neutral-300"
          >
            Начать заново
          </button>
        </div>
      </div>
    </div>
  );
}
