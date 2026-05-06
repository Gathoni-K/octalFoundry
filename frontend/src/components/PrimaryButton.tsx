interface Props {
  label: string
  disabled?: boolean
}

function PrimaryButton({ label, disabled = false }: Props) {
  return (
    <button
      disabled={disabled}
      className="bg-primary text-neutral px-6 py-2 rounded-lg text-base font-semibold cursor-pointer hover:brightness-110 active:brightness-90 active:scale-95 disabled:bg-gray-600 disabled:cursor-not-allowed transition-all duration-150 shadow-lg shadow-primary/20"
    >
      {label}
    </button>
  )
}

export default PrimaryButton