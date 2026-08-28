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
  Zap,
  Volume2,
  VolumeX,
  Layers,
  HelpCircle,
  TrendingDown,
  TrendingUp,
  Minus,
  Activity,
  Compass,
  FileSearch,
  ListOrdered
} from 'lucide-react'
import * as THREE from 'three'
import {
  buildCandidateProfile,
  runTechnicalAgent,
  runExperienceAgent,
  runGrowthAgent,
  runRiskAgent,
  runDebate,
  runFinalReasoning,
  AgentOutput,
  DebateEvent,
  FinalDecision,
  CandidateProfile,
  PipelineStage,
  PipelineEvent
} from '@/lib/pipeline'

function AICore({ stage }: { stage: string }) {
  const group = useMemo(() => new THREE.Group(), [])
  
  const isAnalyzing = stage.includes('ANALYSIS') || stage.includes('PROFILE')
  const isDebating = stage.includes('DEBATE')
  const isComplete = stage === 'COMPLETE' || stage === 'FINAL_DECISION_GENERATED'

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
  const labels = ['01 INTAKE', '02 PROFILE', '03 INDEPENDENT', '04 DEBATE', '05 DECISION']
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
  const [traceLogs, setTraceLogs] = useState<{ time: string; stage: string; message: string }[]>([])
  const [progressPct, setProgressPct] = useState(0)
  const [isFast, setIsFast] = useState(false)

  // Modals & Drawers
  const [showTraceModal, setShowTraceModal] = useState(false)
  const [showHowDecidedModal, setShowHowDecidedModal] = useState(false)
  const [showChallengeModal, setShowChallengeModal] = useState(false)
  const [expandedWhyAgentId, setExpandedWhyAgentId] = useState<string | null>(null)
  const [expandedEvidenceId, setExpandedEvidenceId] = useState<string | null>(null)

  // Candidate Profile State
  const [profile, setProfile] = useState<CandidateProfile>(buildCandidateProfile())

  // Agent States
  const [agentOutputs, setAgentOutputs] = useState<AgentOutput[]>([
    runTechnicalAgent(profile),
    runExperienceAgent(profile),
    runGrowthAgent(profile),
    runRiskAgent(profile)
  ])
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  
  // Debate States
  const [displayedDebateEvents, setDisplayedDebateEvents] = useState<DebateEvent[]>([])
  const [activeSpeakerId, setActiveSpeakerId] = useState<string | null>(null)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [finalDecision, setFinalDecision] = useState<FinalDecision>(
    runFinalReasoning(profile, agentOutputs, runDebate(profile, agentOutputs))
  )

  const eventSourceRef = useRef<EventSource | null>(null)

  const transition = (next: number) => {
    setBusy(true)
    window.setTimeout(() => {
      setBusy(false)
      setScreen(next)
    }, 650)
  }

  // Cleanup EventSource & SpeechSynthesis on unmount
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close()
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  // Start Evaluation Pipeline
  const startEvaluation = async (targetScreen: number = 1) => {
    try {
      const res = await fetch('/api/evaluate', { method: 'POST' })
      const data = await res.json()
      setEvaluationId(data.evaluation_id)
      if (data.profile) setProfile(data.profile)
      
      // Reset agent statuses to WAITING for intake stage
      setAgentOutputs((prev) =>
        prev.map((a) => ({
          ...a,
          status: 'WAITING',
          currentScore: a.initialScore
        }))
      )
      setDisplayedDebateEvents([])
      setLogs(['Pipeline initialized. Ready for candidate intake.'])
      setTraceLogs([{ time: new Date().toLocaleTimeString(), stage: 'INTAKE', message: 'Candidate intake packet received for Maya Chen.' }])
      
      transition(targetScreen)
    } catch (err) {
      console.error('Failed to initialize API:', err)
      transition(targetScreen)
    }
  }

  // Stream Pipeline Events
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
        
        const timestamp = new Date().toLocaleTimeString()

        if (payload.message) {
          setLogs((prev) => [...prev.slice(-4), payload.message])
          setTraceLogs((prev) => [
            ...prev,
            { time: timestamp, stage: payload.stage.replace(/_/g, ' '), message: payload.message }
          ])
        }

        if (payload.agent) {
          setActiveAgentId(payload.agent)
        }

        // Update Agent States based on fine-grained stages
        if (payload.stage === 'TECHNICAL_ANALYSIS_STARTED') {
          setAgentOutputs((prev) =>
            prev.map((a) => (a.id === 'technical' ? { ...a, status: 'ANALYZING' } : a))
          )
        } else if (payload.stage === 'TECHNICAL_OPINION_LOCKED') {
          setAgentOutputs((prev) =>
            prev.map((a) => (a.id === 'technical' ? { ...a, status: 'COMPLETE' } : a))
          )
        } else if (payload.stage === 'EXPERIENCE_ANALYSIS_STARTED') {
          setAgentOutputs((prev) =>
            prev.map((a) => (a.id === 'experience' ? { ...a, status: 'ANALYZING' } : a))
          )
        } else if (payload.stage === 'EXPERIENCE_OPINION_LOCKED') {
          setAgentOutputs((prev) =>
            prev.map((a) => (a.id === 'experience' ? { ...a, status: 'COMPLETE' } : a))
          )
        } else if (payload.stage === 'GROWTH_ANALYSIS_STARTED') {
          setAgentOutputs((prev) =>
            prev.map((a) => (a.id === 'growth' ? { ...a, status: 'ANALYZING' } : a))
          )
        } else if (payload.stage === 'GROWTH_OPINION_LOCKED') {
          setAgentOutputs((prev) =>
            prev.map((a) => (a.id === 'growth' ? { ...a, status: 'COMPLETE' } : a))
          )
        } else if (payload.stage === 'RISK_ANALYSIS_STARTED') {
          setAgentOutputs((prev) =>
            prev.map((a) => (a.id === 'risk' ? { ...a, status: 'ANALYZING' } : a))
          )
        } else if (payload.stage === 'RISK_OPINION_LOCKED' || payload.stage === 'INDEPENDENT_ANALYSIS_COMPLETE') {
          setAgentOutputs((prev) => prev.map((a) => ({ ...a, status: 'COMPLETE' })))
          setActiveAgentId(null)
        } else if (payload.stage === 'DEBATE_STARTED') {
          const debate = runDebate(profile, agentOutputs)
          setDisplayedDebateEvents([debate[0]])
        } else if (payload.stage === 'DEBATE_CHALLENGE') {
          const debate = runDebate(profile, agentOutputs)
          setDisplayedDebateEvents([debate[0], debate[1]])
        } else if (payload.stage === 'DEBATE_CONFIDENCE_REVISED') {
          const debate = runDebate(profile, agentOutputs)
          setDisplayedDebateEvents([debate[0], debate[1], debate[2]])
          // Update Technical agent revised score
          setAgentOutputs((prev) =>
            prev.map((a) => (a.id === 'technical' ? { ...a, currentScore: 74 } : a))
          )
        } else if (payload.stage === 'DEBATE_COMPLETE') {
          const debate = runDebate(profile, agentOutputs)
          setDisplayedDebateEvents(debate)
        } else if (payload.stage === 'FINAL_DECISION_GENERATED' && payload.data) {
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

  // Voice Debate Audio Playback with Active Speaker Highlighting
  const toggleDebateAudio = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return

    if (isPlayingAudio) {
      window.speechSynthesis.cancel()
      setIsPlayingAudio(false)
      setActiveSpeakerId(null)
      return
    }

    const eventsToSpeak = displayedDebateEvents.length > 0 ? displayedDebateEvents : runDebate(profile, agentOutputs)
    setIsPlayingAudio(true)

    eventsToSpeak.forEach((event, index) => {
      const utterance = new SpeechSynthesisUtterance(`${event.speaker} says: ${event.message}`)
      
      utterance.onstart = () => {
        setActiveSpeakerId(event.id)
      }

      // Assign distinct voice pitches per persona
      if (event.color === 'teal') { utterance.pitch = 0.9; utterance.rate = 1.05 }
      else if (event.color === 'rose') { utterance.pitch = 1.2; utterance.rate = 1.1 }
      else if (event.color === 'gold') { utterance.pitch = 1.0; utterance.rate = 0.95 }
      else { utterance.pitch = 1.1; utterance.rate = 1.0 }

      if (index === eventsToSpeak.length - 1) {
        utterance.onend = () => {
          setIsPlayingAudio(false)
          setActiveSpeakerId(null)
        }
      }

      window.speechSynthesis.speak(utterance)
    })
  }

  // Handle Reset
  const handleReset = async () => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close()
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsPlayingAudio(false)
    setActiveSpeakerId(null)
    await fetch('/api/evaluate/reset', { method: 'POST' }).catch(() => {})
    setEvaluationId(null)
    setUploaded(false)
    setPipelineStage('INTAKE')
    setLogs([])
    setTraceLogs([])
    setProgressPct(0)
    setAgentOutputs([
      runTechnicalAgent(profile),
      runExperienceAgent(profile),
      runGrowthAgent(profile),
      runRiskAgent(profile)
    ])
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
          
          <button
            onClick={() => setShowTraceModal(true)}
            style={{
              background: 'transparent',
              border: '1px solid var(--line)',
              color: 'var(--teal)',
              padding: '2px 8px',
              borderRadius: '4px',
              fontSize: '10px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <Activity size={11} /> View Evaluation Trace ({traceLogs.length})
          </button>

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
              fontSize: '10px',
              cursor: 'pointer'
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

        {/* SCREEN 1: CANDIDATE INTAKE & PROFILE BUILDER */}
        {screen === 1 && (
          <section className="flow-section">
            <div className="section-heading">
              <div className="eyebrow">01 / candidate intake & profile builder</div>
              <h2>
                Give the agents
                <br />
                <em>something real.</em>
              </h2>
              <p>
                Drop a resume and a role brief. VETRA will build a neutral shared evidence context
                before each agent forms an independent view.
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
                  <FileText size={14} /> role brief & target requirements
                </div>
                <h3>{profile.role}</h3>
                <p>
                  Build the operating system for a new category of creative tools. You will shape
                  foundational systems and the team around them.
                </p>

                {/* Feature 4: Role-Aware Requirements */}
                <div style={{ marginTop: '16px', borderTop: '1px dashed var(--line)', paddingTop: '12px' }}>
                  <span style={{ font: '10px var(--font-mono)', color: 'var(--teal)', textTransform: 'uppercase' }}>
                    <Compass size={11} style={{ display: 'inline', marginRight: '4px' }} />
                    Role Requirements Matrix
                  </span>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '8px' }}>
                    {profile.role_requirements.map((req) => (
                      <div
                        key={req.name}
                        style={{
                          padding: '6px 8px',
                          border: '1px solid var(--line)',
                          background: '#090b16',
                          fontSize: '11px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <span style={{ color: '#c9cede' }}>{req.name}</span>
                        <strong style={{ color: 'var(--teal)', font: '10px var(--font-mono)' }}>{req.priority}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Candidate Profile Evidence Context */}
                <div style={{ marginTop: '16px', borderTop: '1px dashed var(--line)', paddingTop: '12px' }}>
                  <span style={{ font: '10px var(--font-mono)', color: 'var(--gold)', textTransform: 'uppercase' }}>
                    <Layers size={11} style={{ display: 'inline', marginRight: '4px' }} />
                    Extracted Neutral Evidence ({profile.evidence.length} items)
                  </span>
                  <div className="tag-row" style={{ marginTop: '8px' }}>
                    {profile.skills.map((s) => (
                      <span key={s.name} title={`Linked to evidence: ${s.evidence_ids.join(', ')}`}>
                        {s.name} <small style={{ opacity: 0.6 }}>[{s.evidence_ids.length}]</small>
                      </span>
                    ))}
                  </div>
                </div>

                <button className="edit-link" onClick={() => setUploaded(true)}>
                  <RotateCcw size={13} /> use default packet ({profile.candidate})
                </button>
              </div>
            </div>

            {/* Live Pipeline Log */}
            {logs.length > 0 && (
              <div className="notice" style={{ marginTop: '20px' }}>
                <BrainCircuit size={15} />
                <div>
                  <strong>Profile Builder Log:</strong> {logs[logs.length - 1]}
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
                <span>{profile.candidate}</span>
                <small>{profile.role}</small>
              </div>
            </div>

            {/* Pipeline State Banner */}
            {logs.length > 0 && (
              <div
                className="notice"
                style={{ marginTop: '24px', justifyContent: 'space-between' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className="pulse-dot" />
                  <span>
                    <strong>State:</strong> {pipelineStage.toLowerCase().replace(/_/g, ' ')} —{' '}
                    {logs[logs.length - 1]}
                  </span>
                </div>
                <span style={{ fontWeight: 'bold' }}>{progressPct}%</span>
              </div>
            )}

            {/* 4 Independent Agent Cards */}
            <div className="agent-grid">
              {agentOutputs.map((agent) => {
                const isActive = activeAgentId === agent.id || agent.status === 'ANALYZING'
                const isDone = agent.status === 'COMPLETE'
                return (
                  <article
                    className={`agent-card ${agent.color}`}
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
                            <ShieldCheck size={12} style={{ color: 'var(--teal)' }} /> OPINION LOCKED
                          </>
                        ) : isActive ? (
                          <>
                            <span className="pulse-dot" /> EVALUATING...
                          </>
                        ) : (
                          <>
                            <LockKeyhole size={12} /> QUEUED
                          </>
                        )}
                      </span>
                    </div>

                    <h3>{agent.name}</h3>
                    <p className="agent-role">{agent.role}</p>

                    <div className="meter-label">
                      <span>initial confidence</span>
                      <strong>{agent.initialScore}%</strong>
                    </div>
                    <div className="meter">
                      <i
                        style={{
                          width: `${isDone || isActive ? agent.initialScore : 0}%`,
                          transition: 'width 0.8s ease'
                        }}
                      />
                    </div>

                    {/* Feature 6: Evidence Strength Indicator */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                      <span style={{ font: '9px var(--font-mono)', color: 'var(--muted)' }}>EVIDENCE STRENGTH</span>
                      <span
                        style={{
                          font: '9px var(--font-mono)',
                          padding: '1px 6px',
                          border: '1px solid var(--line)',
                          color: agent.evidenceStrength === 'HIGH' ? 'var(--teal)' : 'var(--gold)'
                        }}
                      >
                        {agent.evidenceStrength}
                      </span>
                    </div>

                    <p className="quote">“{agent.quote}”</p>

                    {/* Feature 1: "Why did this agent say that?" Drawer button */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px' }}>
                      <button
                        onClick={() =>
                          setExpandedWhyAgentId(expandedWhyAgentId === agent.id ? null : agent.id)
                        }
                        style={{
                          background: 'none',
                          border: '1px solid var(--line)',
                          color: 'var(--teal)',
                          padding: '3px 8px',
                          fontSize: '10px',
                          font: '10px var(--font-mono)',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}
                      >
                        <HelpCircle size={11} /> Why did this agent say that?
                      </button>
                    </div>

                    {/* "Why?" Interactive Breakdown */}
                    {expandedWhyAgentId === agent.id && (
                      <div
                        style={{
                          marginTop: '12px',
                          padding: '10px',
                          background: '#090b16',
                          border: '1px solid var(--teal)',
                          fontSize: '11px',
                          color: '#c9cede',
                          lineHeight: '1.5'
                        }}
                      >
                        <strong style={{ color: 'var(--teal)', display: 'block', fontSize: '10px', textTransform: 'uppercase' }}>
                          Evidence Reasoning Breakdown:
                        </strong>
                        <div style={{ marginTop: '6px' }}>
                          <span style={{ color: 'var(--muted)', fontSize: '10px' }}>TARGET CLAIM:</span>
                          <div style={{ color: '#fff', fontStyle: 'italic', marginTop: '2px' }}>&quot;{agent.whyBreakdown.claim}&quot;</div>
                        </div>

                        <div style={{ marginTop: '6px', borderTop: '1px dashed #252b42', paddingTop: '6px' }}>
                          <span style={{ color: 'var(--gold)', fontSize: '10px' }}>SOURCE EVIDENCE ({agent.whyBreakdown.sourceLocation}):</span>
                          <div style={{ fontSize: '10px', color: '#c9cede' }}>&quot;{agent.whyBreakdown.sourceQuote}&quot;</div>
                        </div>

                        {agent.whyBreakdown.crossCheckQuote && (
                          <div style={{ marginTop: '6px', borderTop: '1px dashed #252b42', paddingTop: '6px' }}>
                            <span style={{ color: 'var(--rose)', fontSize: '10px' }}>CROSS-CHECK ({agent.whyBreakdown.crossCheckLocation}):</span>
                            <div style={{ fontSize: '10px', color: '#c9cede' }}>&quot;{agent.whyBreakdown.crossCheckQuote}&quot;</div>
                          </div>
                        )}

                        <div style={{ marginTop: '8px', padding: '6px', background: 'rgba(61, 229, 209, 0.1)', border: '1px solid var(--teal)', fontSize: '10px' }}>
                          <strong>VERIFICATION STATUS:</strong> {agent.whyBreakdown.assessmentVerified ? 'VERIFIED' : 'NOT FULLY VERIFIED'}
                          <p style={{ margin: '2px 0 0', color: 'var(--muted)' }}>{agent.whyBreakdown.explanation}</p>
                        </div>
                      </div>
                    )}

                    {/* Feature 5: Risk Agent Classification breakdown */}
                    {agent.id === 'risk' && agent.riskClassification && (
                      <div
                        style={{
                          marginTop: '12px',
                          padding: '8px',
                          border: '1px solid var(--rose)',
                          background: 'rgba(237, 120, 149, 0.05)',
                          fontSize: '10px'
                        }}
                      >
                        <strong style={{ color: 'var(--rose)', display: 'block', marginBottom: '4px' }}>
                          RISK AGENT FINDINGS CLASSIFICATION:
                        </strong>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px', color: 'var(--muted)' }}>
                          <div>Material Risks: <strong style={{ color: '#fff' }}>{agent.riskClassification.materialRisks}</strong></div>
                          <div>Evidence Gaps: <strong style={{ color: 'var(--rose)' }}>{agent.riskClassification.evidenceGaps}</strong></div>
                          <div>Contradictions: <strong style={{ color: '#fff' }}>{agent.riskClassification.contradictions}</strong></div>
                          <div>Unsupported Claims: <strong style={{ color: 'var(--rose)' }}>{agent.riskClassification.unsupportedClaims}</strong></div>
                        </div>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>

            {/* Lock Guarantee Banner */}
            <div className="notice" style={{ borderColor: 'var(--teal)' }}>
              <LockKeyhole size={15} />
              <span>
                <strong>LOCKED VIEW GUARANTEE:</strong> Each agent evaluated candidate profile in
                strict isolation. No agent has seen another agent&apos;s score, opinion, or reasoning prior to debate.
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
            <div className="section-heading split">
              <div>
                <div className="eyebrow">03 / agent debate</div>
                <h2>
                  Where opinions
                  <br />
                  <em>get sharper.</em>
                </h2>
                <p>
                  Agents challenge claims, expose evidence gaps, and revise their confidence. The
                  decision is shaped here — never averaged.
                </p>
              </div>

              {/* Bonus Voice Debate Controller */}
              <button
                onClick={toggleDebateAudio}
                style={{
                  background: isPlayingAudio ? '#11252b' : 'transparent',
                  border: '1px solid var(--teal)',
                  color: 'var(--teal)',
                  padding: '8px 14px',
                  borderRadius: '4px',
                  font: '11px var(--font-mono)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                {isPlayingAudio ? <VolumeX size={14} /> : <Volume2 size={14} />}
                {isPlayingAudio ? 'Pause Debate Audio' : '▶ Play Debate Audio (Voice Bonus)'}
              </button>
            </div>

            <div className="debate-layout">
              <div className="debate-thread">
                <div className="thread-line" />
                {(displayedDebateEvents.length > 0 ? displayedDebateEvents : runDebate(profile, agentOutputs)).map(
                  (msg) => {
                    const isSpeaking = activeSpeakerId === msg.id
                    return (
                      <div
                        className="message"
                        key={msg.id}
                        style={{
                          borderLeft: isSpeaking ? '2px solid var(--teal)' : 'none',
                          paddingLeft: isSpeaking ? '12px' : undefined,
                          transition: 'all 0.3s ease'
                        }}
                      >
                        <span className={`message-avatar ${msg.color}`}>
                          {msg.speaker.charAt(0)}
                        </span>
                        <div>
                          <div className="message-meta">
                            <strong>{msg.speaker}</strong>
                            
                            {/* Feature 11: Semantic Event Type Badges */}
                            <span
                              style={{
                                color:
                                  msg.event_type === 'CHALLENGE'
                                    ? 'var(--rose)'
                                    : msg.event_type === 'REVISION'
                                    ? 'var(--teal)'
                                    : 'var(--gold)',
                                font: '10px var(--font-mono)',
                                border: '1px solid currentColor',
                                padding: '1px 5px',
                                textTransform: 'uppercase'
                              }}
                            >
                              {msg.event_type}
                            </span>
                            <span>{msg.timestamp}</span>
                          </div>
                          <p>{msg.message}</p>
                          
                          {msg.confidence_change && (
                            <span className="revision">
                              <RotateCcw size={12} /> CONFIDENCE REVISED · {msg.confidence_change.from}% →{' '}
                              {msg.confidence_change.to}%
                            </span>
                          )}

                          {msg.claimRef && (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                marginTop: '6px',
                                color: 'var(--rose)',
                                font: '10px var(--font-mono)'
                              }}
                            >
                              <AlertTriangle size={11} />
                              Challenged Evidence Ref [{msg.evidence_ids.join(', ')}]
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  }
                )}
              </div>

              <aside className="debate-aside">
                <div className="card-label">
                  <UsersRound size={14} /> debate protocol
                </div>
                <h3>Evidence over consensus.</h3>
                
                {/* Feature 3: Before vs After Debate Comparison */}
                <div style={{ marginTop: '16px', borderTop: '1px solid var(--line)', paddingTop: '14px' }}>
                  <strong style={{ font: '11px var(--font-mono)', color: 'var(--teal)', display: 'block' }}>
                    IMPACT OF DEBATE (BEFORE vs AFTER)
                  </strong>
                  <div style={{ marginTop: '10px', fontSize: '11px' }}>
                    {finalDecision.beforeAfterComparison.map((row) => (
                      <div
                        key={row.agent}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '4px 0',
                          borderBottom: '1px dashed #252b42',
                          color: '#c9cede'
                        }}
                      >
                        <span>{row.agent}</span>
                        <div style={{ font: '11px var(--font-mono)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ color: 'var(--muted)' }}>{row.beforeScore}%</span>
                          <span>→</span>
                          <strong style={{ color: row.change === 'down' ? 'var(--rose)' : row.change === 'up' ? 'var(--teal)' : 'var(--foreground)' }}>
                            {row.afterScore}%
                          </strong>
                          {row.change === 'down' && <TrendingDown size={11} style={{ color: 'var(--rose)' }} />}
                          {row.change === 'up' && <TrendingUp size={11} style={{ color: 'var(--teal)' }} />}
                          {row.change === 'same' && <Minus size={11} style={{ color: 'var(--muted)' }} />}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: '8px', fontSize: '10px', color: 'var(--teal)', font: '10px var(--font-mono)' }}>
                    ✓ Debate changed 3 of 4 perspectives.
                  </div>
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
                      color: 'var(--gold)',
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

        {/* SCREEN 4: FINAL DECISION & REPORT */}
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
                <small style={{ display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'flex-end', marginTop: '4px' }}>
                  {/* Feature 15: Explicit "Not An Average" Indicator */}
                  <ShieldCheck size={12} style={{ color: 'var(--teal)' }} />
                  Reasoning-Based · Not an Average
                </small>
                <button
                  onClick={() => setShowHowDecidedModal(true)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--teal)',
                    font: '10px var(--font-mono)',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    marginTop: '4px'
                  }}
                >
                  How was this decided?
                </button>
              </div>
            </div>

            <div className="report-grid">
              <div className="report-card">
                <div className="card-label">
                  <Sparkles size={14} /> final reasoning engine
                </div>
                <p>{finalDecision.reasoning}</p>

                {/* Feature 14: Final Decision Causal Chain */}
                <div style={{ marginTop: '20px', display: 'grid', gap: '12px' }}>
                  <div style={{ borderLeft: '2px solid var(--teal)', paddingLeft: '12px' }}>
                    <strong style={{ font: '11px var(--font-mono)', color: 'var(--teal)', display: 'block' }}>
                      WHY ADVANCE?
                    </strong>
                    <span style={{ fontSize: '12px', color: '#c9cede' }}>{finalDecision.why_advance}</span>
                  </div>

                  <div style={{ borderLeft: '2px solid var(--violet)', paddingLeft: '12px' }}>
                    <strong style={{ font: '11px var(--font-mono)', color: 'var(--violet)', display: 'block' }}>
                      WHY NOT REJECT?
                    </strong>
                    <span style={{ fontSize: '12px', color: '#c9cede' }}>{finalDecision.why_not_reject}</span>
                  </div>

                  <div style={{ borderLeft: '2px solid var(--gold)', paddingLeft: '12px' }}>
                    <strong style={{ font: '11px var(--font-mono)', color: 'var(--gold)', display: 'block' }}>
                      WHAT DEBATE CHANGED?
                    </strong>
                    <span style={{ fontSize: '12px', color: '#c9cede' }}>{finalDecision.what_debate_changed}</span>
                  </div>

                  <div style={{ borderLeft: '2px solid var(--rose)', paddingLeft: '12px' }}>
                    <strong style={{ font: '11px var(--font-mono)', color: 'var(--rose)', display: 'block' }}>
                      WHAT REMAINS UNCERTAIN?
                    </strong>
                    <span style={{ fontSize: '12px', color: '#c9cede' }}>{finalDecision.what_remains_uncertain}</span>
                  </div>
                </div>

                {/* Feature 9: Evidence Weighting Visualization */}
                <div style={{ marginTop: '24px', borderTop: '1px solid var(--line)', paddingTop: '16px' }}>
                  <span style={{ font: '10px var(--font-mono)', color: 'var(--teal)', textTransform: 'uppercase' }}>
                    Evidence Weighting Indicators (Non-Mathematical)
                  </span>
                  <div style={{ display: 'grid', gap: '8px', marginTop: '10px', fontSize: '11px', color: '#c9cede' }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                        <span>Supporting Evidence Quality</span>
                        <span style={{ font: '10px var(--font-mono)' }}>85%</span>
                      </div>
                      <div className="meter"><i style={{ width: '85%', background: 'var(--teal)' }} /></div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                        <span>Role Relevance</span>
                        <span style={{ font: '10px var(--font-mono)' }}>80%</span>
                      </div>
                      <div className="meter"><i style={{ width: '80%', background: 'var(--gold)' }} /></div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                        <span>Risk Severity</span>
                        <span style={{ font: '10px var(--font-mono)' }}>40%</span>
                      </div>
                      <div className="meter"><i style={{ width: '40%', background: 'var(--rose)' }} /></div>
                    </div>
                  </div>
                </div>

                <div className="next-question">
                  <span>next best question</span>
                  <strong>“{finalDecision.next_best_question}”</strong>
                </div>

                {/* Feature 10: "Challenge This Decision" Interaction */}
                <div style={{ marginTop: '20px' }}>
                  <button
                    onClick={() => setShowChallengeModal(true)}
                    style={{
                      background: 'transparent',
                      border: '1px solid var(--rose)',
                      color: 'var(--rose)',
                      padding: '8px 14px',
                      borderRadius: '4px',
                      font: '11px var(--font-mono)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <AlertTriangle size={13} /> Challenge This Decision / What Would Change It?
                  </button>
                </div>
              </div>

              <div className="report-card positions">
                {/* Feature 2: Evidence Lineage Trail */}
                <div style={{ borderBottom: '1px solid var(--line)', paddingBottom: '16px', marginBottom: '20px' }}>
                  <div className="card-label">
                    <ListOrdered size={14} /> evidence lineage trail
                  </div>
                  <div style={{ marginTop: '10px', fontSize: '11px', color: '#c9cede', lineHeight: '1.6' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--gold)' }}>
                      <strong>Evidence #07:</strong> &quot;Shadow testing phase&quot; [14:32]
                    </div>
                    <div style={{ borderLeft: '1px dashed var(--line)', marginLeft: '10px', paddingLeft: '12px', marginTop: '4px' }}>
                      <div>↓ Tech Agent initial assessment (82%)</div>
                      <div>↓ Risk Agent challenges live migration claim</div>
                      <div>↓ Tech Agent revises confidence (82% → 74%)</div>
                      <div>↓ Final reasoning treats gap as testable interview probe</div>
                    </div>
                  </div>
                </div>

                <div className="card-label">
                  <UsersRound size={14} /> agent positions (initial vs revised)
                </div>
                {finalDecision.agentPositions.map((a) => (
                  <div className="position" key={a.name}>
                    <span className={`mini-dot ${a.color}`} />
                    <span>{a.name}</span>
                    <div>
                      {a.initialScore !== a.revisedScore ? (
                        <span style={{ color: 'var(--muted)', font: '11px var(--font-mono)' }}>
                          {a.initialScore}% → <strong style={{ color: 'var(--teal)' }}>{a.revisedScore}%</strong>
                        </span>
                      ) : (
                        <strong>{a.revisedScore}%</strong>
                      )}
                    </div>
                  </div>
                ))}

                {/* Feature 7: Structured Unresolved Disagreement Alert Card */}
                <div
                  style={{
                    marginTop: '24px',
                    padding: '14px',
                    border: '1px solid var(--rose)',
                    background: 'rgba(237, 120, 149, 0.05)'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--rose)', font: '10px var(--font-mono)', textTransform: 'uppercase' }}>
                    <AlertTriangle size={13} />
                    Unresolved Disagreement: {finalDecision.unresolved_disagreement.title}
                  </div>
                  <div style={{ fontSize: '11px', color: '#c9cede', marginTop: '8px' }}>
                    <div><strong>RISK VIEW:</strong> {finalDecision.unresolved_disagreement.riskView}</div>
                    <div style={{ marginTop: '4px' }}><strong>TECHNICAL VIEW:</strong> {finalDecision.unresolved_disagreement.technicalView}</div>
                    <div style={{ marginTop: '6px', color: 'var(--gold)', font: '10px var(--font-mono)' }}>
                      STATUS: {finalDecision.unresolved_disagreement.status}
                    </div>
                  </div>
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

      {/* Feature 16: View Evaluation Trace Modal */}
      {showTraceModal && (
        <div className="transition-overlay" style={{ background: 'rgba(9,11,22,0.95)' }}>
          <div
            style={{
              width: '90%',
              maxWidth: '720px',
              maxHeight: '80vh',
              background: '#0e1221',
              border: '1px solid var(--teal)',
              padding: '24px',
              overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, color: 'var(--teal)', font: '14px var(--font-mono)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Activity size={16} /> Evaluation Trace / Pipeline Activity Log
              </h3>
              <button onClick={() => setShowTraceModal(false)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: '8px', fontSize: '11px' }}>
              {traceLogs.map((log, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '70px 140px 1fr',
                    gap: '10px',
                    padding: '8px',
                    borderBottom: '1px solid var(--line)',
                    color: '#c9cede'
                  }}
                >
                  <span style={{ color: 'var(--muted)', font: '10px var(--font-mono)' }}>{log.time}</span>
                  <strong style={{ color: 'var(--teal)', font: '10px var(--font-mono)' }}>{log.stage}</strong>
                  <span>{log.message}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* "How Was This Decided?" Modal */}
      {showHowDecidedModal && (
        <div className="transition-overlay" style={{ background: 'rgba(9,11,22,0.95)' }}>
          <div
            style={{
              width: '90%',
              maxWidth: '600px',
              background: '#0e1221',
              border: '1px solid var(--teal)',
              padding: '24px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, color: 'var(--teal)', font: '14px var(--font-mono)' }}>
                How Was This Decision Formed? (Non-Averaged Synthesis)
              </h3>
              <button onClick={() => setShowHowDecidedModal(false)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: '10px', fontSize: '12px', color: '#c9cede' }}>
              {finalDecision.howItWasDecidedSteps.map((step, idx) => (
                <div key={idx} style={{ padding: '8px', border: '1px solid var(--line)', background: '#090b16' }}>
                  {step}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* "Challenge Decision" Modal */}
      {showChallengeModal && (
        <div className="transition-overlay" style={{ background: 'rgba(9,11,22,0.95)' }}>
          <div
            style={{
              width: '90%',
              maxWidth: '600px',
              background: '#0e1221',
              border: '1px solid var(--rose)',
              padding: '24px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0, color: 'var(--rose)', font: '14px var(--font-mono)' }}>
                Challenge Decision: What Would Change This Outcome?
              </h3>
              <button onClick={() => setShowChallengeModal(false)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: '12px', fontSize: '12px', color: '#c9cede' }}>
              <div style={{ borderLeft: '2px solid var(--rose)', paddingLeft: '12px' }}>
                <strong style={{ font: '11px var(--font-mono)', color: 'var(--rose)', display: 'block' }}>PRIMARY UNCERTAINTY</strong>
                <p style={{ margin: '4px 0 0' }}>{finalDecision.challengeContext.primaryUncertainty}</p>
              </div>

              <div style={{ borderLeft: '2px solid var(--teal)', paddingLeft: '12px' }}>
                <strong style={{ font: '11px var(--font-mono)', color: 'var(--teal)', display: 'block' }}>PROBE IN INTERVIEW</strong>
                <p style={{ margin: '4px 0 0', fontWeight: 'bold' }}>“{finalDecision.challengeContext.nextBestQuestion}”</p>
              </div>

              <div style={{ borderLeft: '2px solid var(--gold)', paddingLeft: '12px' }}>
                <strong style={{ font: '11px var(--font-mono)', color: 'var(--gold)', display: 'block' }}>EXPECTED SIGNAL TO LOOK FOR</strong>
                <p style={{ margin: '4px 0 0' }}>{finalDecision.challengeContext.expectedSignal}</p>
              </div>
            </div>
          </div>
        </div>
      )}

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
              ? 'Extracting candidate evidence context…'
              : screen === 2
              ? 'Dispatching independent agents in isolation…'
              : screen === 3
              ? 'Initiating debate protocol…'
              : 'Synthesizing final decision…'}
          </p>
        </div>
      )}
    </main>
  )
}
