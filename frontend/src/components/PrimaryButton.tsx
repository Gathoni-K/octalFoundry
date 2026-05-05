interface Props {
  label: string
  disabled?: boolean
}

function PrimaryButton({ label, disabled = false }: Props) {
  return (
    <button
      disabled={disabled}
      className="bg-blue-600 text-white px-6 py-2 rounded-lg text-base cursor-pointer hover:bg-blue-700 active:bg-blue-800 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
    >
      {label}
    </button>
  )
}

export default PrimaryButton