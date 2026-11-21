import { CircleCheck, Columns2, FlaskConical, ShieldAlert } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { data } from '../../data'
import type { Derived } from '../../domain/derive'
import type { CodeSubmission, SimilarityFlag } from '../../domain/types'
import { fmtTime, pct } from '../../lib/format'
import { Badge, Empty, Ring, Section } from '../../ui/bits'
import { Button } from '../../ui/Button'
import { useIsland } from '../../ui/Island'
import { Segmented } from '../../ui/Segmented'
import { Sheet } from '../../ui/Sheet'

type Filter = 'open' | 'decided'

/** Code similarity review, shared by organizers and chief judges. */
export function SimilarityFlags({ d }: { d: Derived }) {
  const island = useIsland()
  const [filter, setFilter] = useState<Filter>('open')
  const [compare, setCompare] = useState<SimilarityFlag | null>(null)
  const { b } = d
  if (!b.flags.length) return <Empty icon={<FlaskConical />} title="No similarity flags" />
  const sub = (id: string) => b.submissions.find((s) => s.id === id)
  const rows = b.flags.filter((f) => (filter === 'open' ? f.status === 'open' : f.status !== 'open')).sort((a, z) => z.score - a.score)
  const decide = async (f: SimilarityFlag, status: SimilarityFlag['status']) => {
    setCompare(null)
    await island.run(data.decideFlag(f.id, status), status === 'cleared' ? 'Flag cleared' : status === 'open' ? 'Back in review' : 'Similarity confirmed', status === 'confirmed' ? 'Logged for the organizers to act on.' : undefined)
  }

  return (
    <Section className="glass card">
      <div className="card-head" style={{ flexWrap: 'wrap' }}>
        <div>
          <h3>Code similarity</h3>
          <p>Pairs of submissions that look alike. A flag is a prompt to look, not a verdict.</p>
        </div>
        <Segmented
          label="Show"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'open', label: 'To review', count: b.flags.filter((f) => f.status === 'open').length },
            { value: 'decided', label: 'Decided', count: b.flags.filter((f) => f.status !== 'open').length },
          ]}
        />
      </div>
      {!rows.length ? (
        <Empty icon={<CircleCheck />} title={filter === 'open' ? 'Nothing left to review' : 'No decisions yet'} />
      ) : (
        <div className="list">
          {rows.map((f) => {
            const A = sub(f.submissionA)
            const B = sub(f.submissionB)
            const q = b.questions.find((x) => x.id === f.questionId)
            return (
              <motion.div layout key={f.id} className="list-row" style={{ flexWrap: 'wrap' }}>
                <Ring value={f.score * 100} size={52} stroke={5} color={f.score > 0.85 ? 'var(--red)' : 'var(--amber)'}>
                  {pct(f.score, 1)}%
                </Ring>
                <div className="grow" style={{ minWidth: 220 }}>
                  <div className="title">
                    {d.team(A?.teamId ?? '')?.name ?? 'Team'} and {d.team(B?.teamId ?? '')?.name ?? 'Team'}
                  </div>
                  <div className="sub">
                    {q?.title}. {f.score > 0.85 ? 'Very close match' : 'Partial match'}
                  </div>
                </div>
                <Button size="sm" variant="soft" icon={<Columns2 />} onClick={() => setCompare(f)}>
                  Compare
                </Button>
                {f.status !== 'open' && (
                  <Badge tone={f.status === 'cleared' ? 'green' : 'red'} dot>
                    {f.status === 'cleared' ? 'Cleared' : 'Confirmed'}
                  </Badge>
                )}
              </motion.div>
            )
          })}
        </div>
      )}

      <Sheet
        open={!!compare}
        onClose={() => setCompare(null)}
        width={980}
        title="Compare submissions"
        subtitle={compare ? `${b.questions.find((x) => x.id === compare.questionId)?.title}. ${pct(compare.score, 1)}% similar. Matching lines are highlighted.` : ''}
        footer={
          compare && compare.status === 'open' ? (
            <>
              <Button variant="ghost" onClick={() => decide(compare, 'cleared')}>
                Clear flag
              </Button>
              <Button variant="danger" icon={<ShieldAlert />} onClick={() => decide(compare, 'confirmed')}>
                Confirm similarity
              </Button>
            </>
          ) : compare ? (
            <Button variant="ghost" onClick={() => decide(compare, 'open')}>
              Reopen for review
            </Button>
          ) : undefined
        }
      >
        {compare && <CodeCompare d={d} a={sub(compare.submissionA)} b={sub(compare.submissionB)} />}
      </Sheet>
    </Section>
  )
}

const norm = (line: string) => line.trim().replace(/\s+/g, ' ')

function CodeCompare({ d, a, b }: { d: Derived; a?: CodeSubmission; b?: CodeSubmission }) {
  if (!a || !b) return <Empty icon={<FlaskConical />} title="Submission not found" />
  const linesA = a.sourceCode.split('\n')
  const linesB = b.sourceCode.split('\n')
  const setA = new Set(linesA.map(norm).filter((l) => l.length > 2))
  const setB = new Set(linesB.map(norm).filter((l) => l.length > 2))
  return (
    <div className="compare">
      {[
        { s: a, lines: linesA, other: setB },
        { s: b, lines: linesB, other: setA },
      ].map(({ s, lines, other }) => (
        <div key={s.id} className="compare-col">
          <div className="compare-head">
            <strong>{d.team(s.teamId)?.name}</strong>
            <span className="faint tabular">
              {s.passed}/{s.total} tests, sent {fmtTime(s.submittedAt)}
            </span>
          </div>
          <pre className="compare-code">
            {lines.map((l, i) => (
              <span key={i} className={norm(l).length > 2 && other.has(norm(l)) ? 'is-match' : undefined}>
                <i>{i + 1}</i>
                {l || ' '}
              </span>
            ))}
          </pre>
        </div>
      ))}
    </div>
  )
}
