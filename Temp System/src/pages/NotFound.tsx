import { ArrowLeft } from 'lucide-react'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { Monogram } from '../ui/bits'
import { Glass } from '../ui/Glass'
import { spring } from '../ui/motion'

export function NotFound() {
  return (
    <div className="center-screen">
      <motion.div initial={{ opacity: 0, y: 20, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={spring.sheet}>
        <Glass className="card" tone="strong" style={{ padding: 36, textAlign: 'center', display: 'grid', justifyItems: 'center', gap: 14, maxWidth: 420 }}>
          <Monogram size={44} draw />
          <h1 style={{ fontSize: 28 }}>This page is not here</h1>
          <p className="muted">The link may be old, or the page moved.</p>
          <Link to="/" className="btn btn--primary">
            <ArrowLeft size={16} /> Back to CoMax
          </Link>
        </Glass>
      </motion.div>
    </div>
  )
}
