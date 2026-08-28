'use client'

import { useMemo, useState, useEffect, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, Line, OrbitControls, Stars } from '@react-three/drei'
import {
  ArrowRight,
  BrainCircuit,
  Check,
  ChevronLeft,
  CircleDot,
  FileText,
  LockKeyhole,
  MessageSquareText,
  RotateCcw,
  Sparkles,
  Upload,
  UserRound,
  UsersRound,
  X,
  ShieldCheck,
  AlertTriangle,
  Zap
} from 'lucide-react'
import * as THREE from 'three'
import {
  MOCK_CANDIDATE,
  INITIAL_AGENTS,
  DEBATE_EVENTS,
  MOCK_FINAL_DECISION,
  AgentOutput,
  DebateEvent,
  FinalDecision,
  PipelineStage,
  PipelineEvent
} from '@/lib/pipeline'

function AICore({ stage }: { stage: string }) {
  const group = useMemo(() => new THREE.Group(), [])
  
  const isAnalyzing = stage.includes('ANALYZING') || stage.includes('BUILDING')
  const isDebating = stage.includes('DEBATE')
  const isComplete = stage === 'COMPLETE' || stage === 'FINAL_DECISION'

  const rotationSpeed = isDebating ? 0.55 : isAnalyzing ? 0.38 : isComplete ? 0.18 : 0.24
  const emissiveIntensity = isDebating ? 4.2 : isAnalyzing ? 3.5 : 2.4

  useFrame((_, delta) => {
    group.rotation.y += delta * rotationSpeed
    group.rotation.x = Math.sin(Date.now() * 0.0004) * 0.14
  })

  return (
    <group ref={group}>
      <mesh>
        <icosahedronGeometry args={[1.05, 2]} />
        <meshStandardMaterial
          color={isDebating ? '#9b8cff' : '#8b7cff'}
          emissive={isDebating ? '#4a39b3' : '#302b73'}
          emissiveIntensity={emissiveIntensity}
          wireframe
        />
      </mesh>
      <mesh scale={0.56}>
        <icosahedronGeometry args={[1, 2]} />
        <meshStandardMaterial
          color="#3de5d1"
          emissive="#0e776f"
          emissiveIntensity={isAnalyzing ? 5.0 : 4.0}
        />
      </mesh>
      <Line
        points={[[0, -1.45, 0], [0, 1.45, 0]]}
        color="#3de5d1"
        lineWidth={1}
        transparent
        opacity={0.35}
      />
    </group>
  )
}

function CoreScene({ stage = 'INTAKE' }: { stage?: string }) {
  return (
    <div className="core-scene" aria-label="Animated VETRA intelligence core">
      <Canvas camera={{ position: [0, 0, 4.4], fov: 40 }} dpr={[1, 1.5]}>
        <color attach="background" args={['#090b16']} />
        <ambientLight intensity={0.7} />
        <pointLight position={[2, 2, 3]} color="#3de5d1" intensity={18} />
        <pointLight position={[-2, -1, 2]} color="#8b7cff" intensity={14} />
        <Stars radius={5} depth={3} count={260} factor={1.5} saturation={0} fade speed={0.3} />
        <Float speed={1.1} rotationIntensity={0.3} floatIntensity={0.4}>
          <AICore stage={stage} />
        </Float>
        <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.35} />
      </Canvas>
      <div className="core-caption">
        <span className="pulse-dot" /> live reasoning core · {stage.toLowerCase().replace(/_/g, ' ')}
      </div>
    </div>
  )
}

function Progress({ step }: { step: number }) {
  const labels = ['Start', 'Candidate', 'Analysis', 'Debate', 'Report']
  return (
    <div className="progress">
      {labels.map((label, i) => (
        <div className={`progress-item ${i <= step ? 'active' : ''}`} key={label}>
          <span>
            {i < step ? <Check size={12} /> : i === step ? <CircleDot size={12} /> : i + 1}
          </span>
          {label}
        </div>
      ))}
    </div>
  )
}

function Button({
  children,
  onClick,
  variant = 'primary',
  disabled = false
}: {
  children: React.ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost'
  disabled?: boolean
}) {
  return (
    <button className={`action-button ${variant}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  )
}

export default function VetraDemo() {
  const [screen, setScreen] = useState(0)
  const [busy, setBusy] = useState(false)
  const [uploaded, setUploaded] = useState(false)
  const [evaluationId, setEvaluationId] = useState<string | null>(null)
  const [pipelineStage, setPipelineStage] = useState<PipelineStage>('INTAKE')
  const [logs, setLogs] = useState<string[]>([])
  const [progressPct, setProgressPct] = useState(0)
  const [isFast, setIsFast] = useState(false)
  
  // Agent states
  const [agentOutputs, setAgentOutputs] = useState<AgentOutput[]>(INITIAL_AGENTS)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  
  // Debate messages
  const [displayedDebateEvents, setDisplayedDebateEvents] = useState<DebateEvent[]>([])
  const [finalDecision, setFinalDecision] = useState<FinalDecision>(MOCK_FINAL_DECISION)
  const [expandedEvidence, setExpandedEvidence] = useState<string | null>(null)

  const eventSourceRef = useRef<EventSource | null>(null)

  const transition = (next: number) => {
    setBusy(true)
    window.setTimeout(() => {
      setBusy(false)
      setScreen(next)
    }, 650)
  }

  // Cleanup event source
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
      }
    }
  }, [])

  // Start Evaluation Pipeline
  const startEvaluation = async (targetScreen: number = 1) => {
    try {
      const res = await fetch('/api/evaluate', { method: 'POST' })
      const data = await res.json()
      setEvaluationId(data.evaluation_id)
      
      // Reset agent statuses
      setAgentOutputs(
        INITIAL_AGENTS.map((a) => ({
          ...a,
          status: 'WAITING'
        }))
      )
      setDisplayedDebateEvents([])
      setLogs(['Pipeline initialized. Ready for candidate intake.'])
      
      transition(targetScreen)
    } catch (err) {
      console.error('Failed to start evaluation API:', err)
      transition(targetScreen)
    }
  }

  // Stream pipeline events
  const startPipelineStream = (evalId: string) => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
    }

    const url = `/api/evaluate/${evalId}/stream${isFast ? '?fast=true' : ''}`
    const es = new EventSource(url)
    eventSourceRef.current = es

    es.onmessage = (event) => {
      try {
        const payload: PipelineEvent = JSON.parse(event.data)
        setPipelineStage(payload.stage)
        setProgressPct(payload.progress)
        
        if (payload.message) {
          setLogs((prev) => [...prev.slice(-4), payload.message])
        }

        if (payload.agent) {
          setActiveAgentId(payload.agent)
        }

        // Update Agent States based on pipeline stage
        if (payload.stage === 'TECHNICAL_ANALYZING') {
          setAgentOutputs((prev) =>
            prev.map((a) =>
              a.id === 'technical' ? { ...a, status: 'ANALYZING' } : a
            )
          )
        } else if (payload.stage === 'HR_ANALYZING') {
          setAgentOutputs((prev) =>
            prev.map((a) =>
              a.id === 'technical'
                ? { ...a, status: 'COMPLETE' }
                : a.id === 'experience'
                ? { ...a, status: 'ANALYZING' }
                : a
            )
          )
        } else if (payload.stage === 'HIRING_MANAGER_ANALYZING') {
          setAgentOutputs((prev) =>
            prev.map((a) =>
              a.id === 'experience'
                ? { ...a, status: 'COMPLETE' }
                : a.id === 'growth'
                ? { ...a, status: 'ANALYZING' }
                : a
            )
          )
        } else if (payload.stage === 'SKEPTIC_ANALYZING') {
          setAgentOutputs((prev) =>
            prev.map((a) =>
              a.id === 'growth'
                ? { ...a, status: 'COMPLETE' }
                : a.id === 'risk'
                ? { ...a, status: 'ANALYZING' }
                : a
            )
          )
        } else if (payload.stage === 'INDEPENDENT_ANALYSIS_COMPLETE') {
          setAgentOutputs((prev) =>
            prev.map((a) => ({ ...a, status: 'COMPLETE' }))
          )
          setActiveAgentId(null)
        } else if (payload.stage === 'DEBATE_STARTED') {
          setDisplayedDebateEvents([DEBATE_EVENTS[0]])
        } else if (payload.stage === 'DEBATE_ROUND_1') {
          setDisplayedDebateEvents([DEBATE_EVENTS[0], DEBATE_EVENTS[1], DEBATE_EVENTS[2]])
          // Update Technical agent revised score
          setAgentOutputs((prev) =>
            prev.map((a) =>
              a.id === 'technical' ? { ...a, currentScore: 74 } : a
            )
          )
        } else if (payload.stage === 'DEBATE_ROUND_2' || payload.stage === 'DEBATE_COMPLETE') {
          setDisplayedDebateEvents(DEBATE_EVENTS)
        } else if (payload.stage === 'FINAL_DECISION' && payload.data) {
          setFinalDecision(payload.data)
        } else if (payload.stage === 'COMPLETE') {
          es.close()
        }
      } catch (err) {
        console.error('Error parsing SSE event:', err)
      }
    }

    es.onerror = () => {
      es.close()
    }
  }

  // Handle building candidate profile
  const handleBuildProfile = () => {
    if (!evaluationId) {
      startEvaluation(2)
      return
    }
    transition(2)
    startPipelineStream(evaluationId)
  }

  // Handle reset
  const handleReset = async () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
    }
    await fetch('/api/evaluate/reset', { method: 'POST' }).catch(() => {})
    setEvaluationId(null)
    setUploaded(false)
    setPipelineStage('INTAKE')
    setLogs([])
    setProgressPct(0)
    setAgentOutputs(INITIAL_AGENTS)
    setDisplayedDebateEvents([])
    setScreen(0)
  }

  return (
    <main className="vetra-app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <BrainCircuit size={18} />
          </span>
          <span>VETRA</span>
          <small>candidate intelligence</small>
        </div>
        <div className="header-meta">
          <span className="status-live">
            <span className="pulse-dot" /> system online
          </span>
          <span className="workspace">Workspace / Product hiring</span>
          <button
            className="demo-toggle"
            onClick={() => setIsFast(!isFast)}
            title="Toggle fast demo mode"
            style={{
              background: 'transparent',
              border: '1px solid var(--line)',
              color: isFast ? 'var(--teal)' : 'var(--muted)',
              padding: '2px 8px',
              borderRadius: '4px',
              fontSize: '10px'
            }}
          >
            <Zap size={10} style={{ display: 'inline', marginRight: '4px' }} />
            {isFast ? 'FAST DEMO' : 'NORMAL SPEED'}
          </button>
        </div>
      </header>

      {screen > 0 && <Progress step={screen} />}

      <div className="page-wrap">
        {/* SCREEN 0: HERO */}
        {screen === 0 && (
          <section className="hero-grid">
            <div className="hero-copy">
              <div className="eyebrow">
                <Sparkles size={14} /> a second opinion for every hire
              </div>
              <h1>
                Hire with
                <br />
                <em>clarity.</em>
              </h1>
              <p className="hero-sub">
                VETRA brings independent AI perspectives into one considered decision. No black box
                scores. No groupthink. Just better reasoning.
              </p>
              <div className="hero-actions">
                <Button onClick={() => startEvaluation(1)}>
                  Start a candidate review <ArrowRight size={16} />
                </Button>
                <span className="microcopy">
                  <LockKeyhole size={12} /> private by design
                </span>
              </div>
              <div className="hero-stats">
                <div>
                  <strong>04</strong>
                  <span>independent agents</span>
                </div>
                <div>
                  <strong>01</strong>
                  <span>reasoned decision</span>
                </div>
                <div>
                  <strong>0%</strong>
                  <span>score averaging</span>
                </div>
              </div>
            </div>
            <CoreScene stage={pipelineStage} />
          </section>
        )}

        {/* SCREEN 1: INTAKE & PROFILE BUILDING */}
        {screen === 1 && (
          <section className="flow-section">
            <div className="section-heading">
              <div className="eyebrow">01 / candidate intake</div>
              <h2>
                Give the agents
                <br />
                <em>something real.</em>
              </h2>
              <p>
                Drop a resume and a role brief. VETRA will build a shared context before each agent
                forms an independent view.
              </p>
            </div>
            <div className="intake-grid">
              <div
                className={`upload-zone ${uploaded ? 'uploaded' : ''}`}
                onClick={() => setUploaded(true)}
                role="button"
                tabIndex={0}
              >
                <div className="upload-icon">{uploaded ? <Check /> : <Upload />}</div>
                <h3>{uploaded ? 'Candidate packet ready' : 'Drop candidate materials'}</h3>
                <p>
                  {uploaded
                    ? 'maya-chen-resume.pdf · 2 pages + interview-transcript.txt'
                    : 'Resume, portfolio, or interview notes'}
                </p>
                {!uploaded && (
                  <span className="browse">
                    browse files <ArrowRight size={13} />
                  </span>
                )}
              </div>
              <div className="role-card">
                <div className="card-label">
                  <FileText size={14} /> role brief
                </div>
                <h3>Senior Product Engineer</h3>
                <p>
                  Build the operating system for a new category of creative tools. You will shape
                  foundational systems and the team around them.
                </p>
                <div className="tag-row">
                  {MOCK_CANDIDATE.skills.slice(0, 3).map((skill) => (
                    <span key={skill}>{skill}</span>
                  ))}
                </div>
                <button className="edit-link" onClick={() => setUploaded(true)}>
                  <RotateCcw size={13} /> use default packet (Maya Chen)
                </button>
              </div>
            </div>

            {/* Extraction logs bar */}
            {logs.length > 0 && (
              <div className="notice" style={{ marginTop: '20px' }}>
                <BrainCircuit size={15} />
                <div>
                  <strong>Pipeline Log:</strong> {logs[logs.length - 1]}
                </div>
              </div>
            )}

            <div className="flow-footer">
              <button className="back-link" onClick={() => setScreen(0)}>
                <ChevronLeft size={15} /> back
              </button>
              <Button onClick={handleBuildProfile} disabled={!uploaded}>
                Build candidate profile <ArrowRight size={16} />
              </Button>
            </div>
          </section>
        )}

        {/* SCREEN 2: INDEPENDENT ANALYSIS */}
        {screen === 2 && (
          <section className="flow-section">
            <div className="section-heading split">
              <div>
                <div className="eyebrow">02 / independent analysis</div>
                <h2>
                  Four lenses.
                  <br />
                  <em>One candidate.</em>
                </h2>
              </div>
              <div className="candidate-chip">
                <UserRound size={15} />
                <span>{MOCK_CANDIDATE.candidate}</span>
                <small>{MOCK_CANDIDATE.role}</small>
              </div>
            </div>

            {/* Real-time pipeline status indicator */}
            {logs.length > 0 && (
              <div
                className="notice"
                style={{ marginTop: '24px', justifyContent: 'space-between' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="pulse-dot" />
                  <span>
                    <strong>Stage:</strong> {pipelineStage.toLowerCase().replace(/_/g, ' ')} —{' '}
                    {logs[logs.length - 1]}
                  </span>
                </div>
                <span style={{ fontWeight: 'bold' }}>{progressPct}%</span>
              </div>
            )}

            <div className="agent-grid">
              {agentOutputs.map((agent) => {
                const isActive = activeAgentId === agent.id || agent.status === 'ANALYZING'
                const isDone = agent.status === 'COMPLETE'
                return (
                  <article
                    className={`agent-card ${agent.color} ${isActive ? 'active-analyzing' : ''}`}
                    key={agent.name}
                    style={{
                      borderColor: isActive ? 'var(--teal)' : undefined,
                      boxShadow: isActive ? '0 0 20px #3de5d133' : undefined,
                      transition: 'all 0.3s ease'
                    }}
                  >
                    <div className="agent-top">
                      <span className={`agent-orb ${agent.color}`} />
                      <span className="agent-lock">
                        {isDone ? (
                          <>
                            <ShieldCheck size={12} style={{ color: 'var(--teal)' }} /> opinion
                            locked
                          </>
                        ) : isActive ? (
                          <>
                            <span className="pulse-dot" /> evaluating...
                          </>
                        ) : (
                          <>
                            <LockKeyhole size={12} /> queued
                          </>
                        )}
                      </span>
                    </div>

                    <h3>{agent.name}</h3>
                    <p className="agent-role">{agent.role}</p>

                    <div className="meter-label">
                      <span>confidence</span>
                      <strong>{agent.currentScore}%</strong>
                    </div>
                    <div className="meter">
                      <i
                        style={{
                          width: `${isDone || isActive ? agent.currentScore : 0}%`,
                          transition: 'width 0.8s ease'
                        }}
                      />
                    </div>

                    <p className="quote">“{agent.quote}”</p>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="confidence">{agent.confidence} confidence</span>
                      <button
                        onClick={() =>
                          setExpandedEvidence(expandedEvidence === agent.id ? null : agent.id)
                        }
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--muted)',
                          font: '10px var(--font-mono)',
                          cursor: 'pointer',
                          textDecoration: 'underline'
                        }}
                      >
                        {agent.evidence.length} evidence refs
                      </button>
                    </div>

                    {expandedEvidence === agent.id && (
                      <div
                        style={{
                          marginTop: '12px',
                          padding: '8px',
                          background: 'rgba(0,0,0,0.3)',
                          border: '1px solid var(--line)',
                          fontSize: '10px',
                          color: '#c9cede'
                        }}
                      >
                        <strong>Grounding Evidence:</strong>
                        {agent.evidence.map((ev) => (
                          <div key={ev.id} style={{ marginTop: '4px' }}>
                            • [{ev.source}{ev.timestamp ? ` @ ${ev.timestamp}` : ''}]: &quot;{ev.quote}&quot;
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>

            <div className="notice">
              <LockKeyhole size={15} />
              <span>
                Agents have not seen each other&apos;s opinions. Their initial views are strictly
                independent.
              </span>
            </div>

            <div className="flow-footer">
              <button className="back-link" onClick={() => setScreen(1)}>
                <ChevronLeft size={15} /> back
              </button>
              <Button onClick={() => transition(3)}>
                Open the debate <MessageSquareText size={16} />
              </Button>
            </div>
          </section>
        )}

        {/* SCREEN 3: DEBATE */}
        {screen === 3 && (
          <section className="flow-section">
            <div className="section-heading">
              <div className="eyebrow">03 / agent debate</div>
              <h2>
                Where opinions
                <br />
                <em>get sharper.</em>
              </h2>
              <p>
                Agents can challenge evidence, expose gaps, and revise their confidence. The
                decision is shaped here — not averaged.
              </p>
            </div>

            <div className="debate-layout">
              <div className="debate-thread">
                <div className="thread-line" />
                {(displayedDebateEvents.length > 0 ? displayedDebateEvents : DEBATE_EVENTS).map(
                  (msg) => (
                    <div className="message" key={msg.id}>
                      <span className={`message-avatar ${msg.color}`}>
                        {msg.agent.charAt(0)}
                      </span>
                      <div>
                        <div className="message-meta">
                          <strong>{msg.agent}</strong>
                          <span>{msg.timestamp}</span>
                        </div>
                        <p>{msg.message}</p>
                        {msg.revisedScore && (
                          <span className="revision">
                            <RotateCcw size={12} /> confidence revised · {msg.revisedScore.from}% →{' '}
                            {msg.revisedScore.to}%
                          </span>
                        )}
                        {msg.claimRef && (
                          <span
                            style={{
                              display: 'inline-block',
                              marginTop: '4px',
                              color: 'var(--rose)',
                              font: '10px var(--font-mono)'
                            }}
                          >
                            <AlertTriangle size={11} style={{ display: 'inline', marginRight: '4px' }} />
                            Challenged claim: Live DB migration ownership
                          </span>
                        )}
                      </div>
                    </div>
                  )
                )}
              </div>

              <aside className="debate-aside">
                <div className="card-label">
                  <UsersRound size={14} /> debate protocol
                </div>
                <h3>Evidence over consensus.</h3>
                <p>
                  Every claim must point back to candidate evidence. Agents can change their minds,
                  but never hide why.
                </p>
                <div className="debate-rule">
                  <span>3</span>
                  <small>claims surfaced</small>
                </div>
                <div className="debate-rule">
                  <span>1</span>
                  <small>confidence revised (82% → 74%)</small>
                </div>
                <div
                  style={{
                    marginTop: '20px',
                    padding: '12px',
                    border: '1px solid var(--line)',
                    background: '#090b16'
                  }}
                >
                  <span
                    style={{
                      font: '10px var(--font-mono)',
                      color: 'var(--teal)',
                      textTransform: 'uppercase'
                    }}
                  >
                    Active Disagreement
                  </span>
                  <p style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '4px' }}>
                    Risk Agent vs Growth Agent on weighting shadow testing exposure vs overall
                    product trajectory.
                  </p>
                </div>
              </aside>
            </div>

            <div className="flow-footer">
              <button className="back-link" onClick={() => setScreen(2)}>
                <ChevronLeft size={15} /> back
              </button>
              <Button onClick={() => transition(4)}>
                Synthesize final report <ArrowRight size={16} />
              </Button>
            </div>
          </section>
        )}

        {/* SCREEN 4: FINAL DECISION */}
        {screen === 4 && (
          <section className="flow-section report-section">
            <div className="report-top">
              <div>
                <div className="eyebrow">04 / final decision</div>
                <h2>
                  Proceed to
                  <br />
                  <em>conversation.</em>
                </h2>
                <p>VETRA recommends advancing Maya Chen to a structured technical interview.</p>
              </div>
              <div className="recommendation">
                <span>recommendation</span>
                <strong>{finalDecision.recommendation}</strong>
                <small>confidence {finalDecision.confidence}% · non-averaged synthesis</small>
              </div>
            </div>

            <div className="report-grid">
              <div className="report-card">
                <div className="card-label">
                  <Sparkles size={14} /> final reasoning
                </div>
                <p>{finalDecision.reasoning}</p>

                <div style={{ marginTop: '20px', display: 'grid', gap: '10px' }}>
                  <div>
                    <span
                      style={{
                        font: '10px var(--font-mono)',
                        color: 'var(--teal)',
                        textTransform: 'uppercase'
                      }}
                    >
                      Key Strengths
                    </span>
                    <ul
                      style={{
                        margin: '6px 0 0 16px',
                        padding: 0,
                        fontSize: '12px',
                        color: '#c9cede'
                      }}
                    >
                      {finalDecision.strengths.map((str) => (
                        <li key={str}>{str}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <span
                      style={{
                        font: '10px var(--font-mono)',
                        color: 'var(--rose)',
                        textTransform: 'uppercase'
                      }}
                    >
                      Primary Concern / Gap
                    </span>
                    <ul
                      style={{
                        margin: '6px 0 0 16px',
                        padding: 0,
                        fontSize: '12px',
                        color: '#c9cede'
                      }}
                    >
                      {finalDecision.concerns.map((con) => (
                        <li key={con}>{con}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="next-question">
                  <span>next best question</span>
                  <strong>“{finalDecision.next_best_question}”</strong>
                </div>
              </div>

              <div className="report-card positions">
                <div className="card-label">
                  <UsersRound size={14} /> final agent positions
                </div>
                {finalDecision.agentPositions.map((a) => (
                  <div className="position" key={a.name}>
                    <span className={`mini-dot ${a.color}`} />
                    <span>{a.name}</span>
                    <strong>{a.score}%</strong>
                  </div>
                ))}

                <div
                  style={{
                    marginTop: '24px',
                    padding: '12px',
                    border: '1px solid var(--line)',
                    background: '#090b16'
                  }}
                >
                  <span
                    style={{
                      font: '10px var(--font-mono)',
                      color: 'var(--gold)',
                      textTransform: 'uppercase'
                    }}
                  >
                    Unresolved Disagreement
                  </span>
                  <p style={{ fontSize: '11px', color: 'var(--muted)', marginTop: '4px' }}>
                    {finalDecision.unresolved_disagreement}
                  </p>
                </div>
              </div>
            </div>

            <div className="report-footer">
              <button className="back-link" onClick={() => setScreen(0)}>
                <X size={15} /> close review
              </button>
              <Button variant="ghost" onClick={handleReset}>
                Start another review <ArrowRight size={16} />
              </Button>
            </div>
          </section>
        )}
      </div>

      {busy && (
        <div className="transition-overlay">
          <div className="loader-core">
            <span />
            <span />
            <span />
          </div>
          <p>
            {screen === 0
              ? 'Parsing candidate…'
              : screen === 1
              ? 'Building candidate profile…'
              : screen === 2
              ? 'Dispatching independent agents…'
              : screen === 3
              ? 'Initiating debate protocol…'
              : 'Synthesizing final decision…'}
          </p>
        </div>
      )}
    </main>
  )
}
