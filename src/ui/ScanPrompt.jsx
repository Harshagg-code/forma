// Floating prompt beside the cradle. Props only: it renders inside a drei <Html> (its own React root).
export default function ScanPrompt({ label, onClick }) {
  return (
    <button className="prompt" onClick={onClick}>
      <span className="prompt__dot" />
      <span className="prompt__text">{label}</span>
    </button>
  )
}
