import { useExperience } from '../state/ExperienceContext.jsx'
import { useFade } from './Fade.jsx'

export default function Landing() {
  const { actions } = useExperience()
  const fadeThrough = useFade()
  return (
    <div className="landing">
      <p className="landing__label">2037 — A speculative experience</p>
      <h1 className="landing__mark">FORMA</h1>
      <p className="landing__tagline">Perfection, personalised.</p>
      <button className="glass-btn" onClick={() => fadeThrough(actions.start)}>
        Enter the Experience
      </button>
    </div>
  )
}
