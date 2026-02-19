'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { FiSearch, FiPhone, FiMail, FiChevronDown, FiChevronUp, FiClock, FiTrash2, FiUsers, FiTarget, FiTrendingUp, FiAlertCircle, FiRefreshCw, FiX, FiActivity, FiZap, FiBriefcase, FiUser } from 'react-icons/fi'
import { FaLinkedin } from 'react-icons/fa'

// ─── Constants ───────────────────────────────────────────────────────────────

const MANAGER_AGENT_ID = '699736fd6193c0774e0bbb96'
const COMPANY_RESEARCH_AGENT_ID = '699736d24244c70789da255a'
const CONTACT_DISCOVERY_AGENT_ID = '699736e8e6d3f9483e207d7a'
const PROSPECT_SCORING_AGENT_ID = '699736d3af750e230a9028ab'
const HISTORY_KEY = 'prospectiq_search_history'

// ─── Types ───────────────────────────────────────────────────────────────────

interface Prospect {
  full_name: string
  job_title: string
  email: string
  phone: string
  linkedin_url: string
  department: string
  seniority: string
  fit_score: number
  priority_tier: string
  insight: string
  outreach_recommendation: string
}

interface ManagerResponse {
  company_name: string
  company_summary: string
  overall_company_fit: string
  key_buying_signals: string[]
  total_prospects: number
  prospects: Prospect[]
}

interface HistoryEntry {
  companyName: string
  timestamp: string
  results: ManagerResponse
}

// ─── Sample Data ─────────────────────────────────────────────────────────────

const SAMPLE_DATA: ManagerResponse = {
  company_name: 'Acme Technologies',
  company_summary: 'Acme Technologies is a mid-market SaaS company specializing in enterprise resource planning (ERP) solutions. Founded in 2015 and headquartered in Austin, TX, they serve over 2,000 mid-sized businesses. Recent Series C funding of $85M signals rapid growth ambitions and technology modernization initiatives.',
  overall_company_fit: 'Strong fit for AI-powered automation solutions. The company is actively investing in digital transformation, has a growing engineering team, and their leadership has publicly discussed the need for intelligent process automation.',
  key_buying_signals: [
    'Recently hired VP of AI & Innovation',
    'Series C funding closed Q3 2024 - $85M',
    'Public commitment to AI-first product strategy',
    'Legacy system migration in progress',
    'Expanding into European markets'
  ],
  total_prospects: 5,
  prospects: [
    {
      full_name: 'Sarah Chen',
      job_title: 'VP of Engineering',
      email: 'sarah.chen@acmetech.com',
      phone: '+1 (512) 555-0142',
      linkedin_url: 'https://linkedin.com/in/sarahchen',
      department: 'Engineering',
      seniority: 'VP',
      fit_score: 95,
      priority_tier: 'Hot',
      insight: 'Leading the AI integration initiative across all product lines. Spoke at ReInvent 2024 about scaling ML infrastructure.',
      outreach_recommendation: 'Reference her ReInvent talk on ML infrastructure scaling. Position your solution as an accelerator for their AI-first product strategy. Suggest a 15-minute demo focused on engineering team productivity gains.'
    },
    {
      full_name: 'Marcus Johnson',
      job_title: 'CTO',
      email: 'marcus.j@acmetech.com',
      phone: '+1 (512) 555-0198',
      linkedin_url: 'https://linkedin.com/in/marcusjohnson',
      department: 'Technology',
      seniority: 'C-Suite',
      fit_score: 92,
      priority_tier: 'Hot',
      insight: 'Decision maker for all technology purchases. Previously led digital transformation at Oracle. Strong advocate for AI adoption.',
      outreach_recommendation: 'Lead with ROI metrics and enterprise-grade security. Mention case studies from similar ERP companies. Propose an executive briefing on AI transformation roadmaps.'
    },
    {
      full_name: 'Lisa Patel',
      job_title: 'Director of Product',
      email: 'lisa.patel@acmetech.com',
      phone: '+1 (512) 555-0167',
      linkedin_url: 'https://linkedin.com/in/lisapatel',
      department: 'Product',
      seniority: 'Director',
      fit_score: 78,
      priority_tier: 'Warm',
      insight: 'Responsible for roadmap decisions. Her team is evaluating AI copilot features for their ERP platform.',
      outreach_recommendation: 'Focus on product differentiation and time-to-market advantages. Share a whitepaper on AI copilot implementation patterns for SaaS products.'
    },
    {
      full_name: 'David Kim',
      job_title: 'Head of Data Science',
      email: 'david.kim@acmetech.com',
      phone: '+1 (512) 555-0134',
      linkedin_url: 'https://linkedin.com/in/davidkim',
      department: 'Data & Analytics',
      seniority: 'Head',
      fit_score: 71,
      priority_tier: 'Warm',
      insight: 'Building out the ML ops pipeline. Has expressed interest in LLM fine-tuning infrastructure on LinkedIn.',
      outreach_recommendation: 'Engage through technical content. Share documentation on your LLM fine-tuning capabilities. Invite to a technical workshop or webinar.'
    },
    {
      full_name: 'Rachel Torres',
      job_title: 'Procurement Manager',
      email: 'rachel.t@acmetech.com',
      phone: '+1 (512) 555-0155',
      linkedin_url: 'https://linkedin.com/in/racheltorres',
      department: 'Operations',
      seniority: 'Manager',
      fit_score: 45,
      priority_tier: 'Cold',
      insight: 'Handles vendor evaluations and contract negotiations. Key gatekeeper for new software purchases.',
      outreach_recommendation: 'Engage only after establishing champion in Engineering or Product. Prepare competitive pricing sheets and compliance documentation for when the deal reaches procurement stage.'
    }
  ]
}

// ─── Error Boundary ──────────────────────────────────────────────────────────

class InlineErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Markdown Renderer ───────────────────────────────────────────────────────

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ─── Response Parser ─────────────────────────────────────────────────────────

function parseAgentResponse(result: any): ManagerResponse | null {
  try {
    let data = result?.response?.result

    if (typeof data === 'string') {
      try { data = JSON.parse(data) } catch (e) { /* not JSON string */ }
    }

    if (data?.result) {
      data = data.result
      if (typeof data === 'string') {
        try { data = JSON.parse(data) } catch (e) { /* not JSON string */ }
      }
    }

    if (!data?.prospects && result?.raw_response) {
      try { data = JSON.parse(result.raw_response) } catch (e) { /* not JSON string */ }
    }

    if (!data?.prospects && result?.response?.message) {
      try {
        const parsed = JSON.parse(result.response.message)
        if (parsed.prospects) data = parsed
      } catch (e) { /* not JSON string */ }
    }

    // Try text field as JSON
    if (!data?.prospects && result?.response?.result?.text) {
      const textVal = result.response.result.text
      if (typeof textVal === 'string') {
        try {
          const parsed = JSON.parse(textVal)
          if (parsed.prospects || parsed.company_name) data = parsed
        } catch (e) { /* not JSON string */ }
      }
    }

    if (data && (data.prospects || data.company_name)) {
      return {
        company_name: data.company_name || '',
        company_summary: data.company_summary || '',
        overall_company_fit: data.overall_company_fit || '',
        key_buying_signals: Array.isArray(data.key_buying_signals) ? data.key_buying_signals : [],
        total_prospects: data.total_prospects || 0,
        prospects: Array.isArray(data.prospects)
          ? data.prospects.map((p: any) => ({
              full_name: p.full_name || p.name || '',
              job_title: p.job_title || p.title || '',
              email: p.email || '',
              phone: p.phone || '',
              linkedin_url: p.linkedin_url || p.linkedin || '',
              department: p.department || '',
              seniority: p.seniority || '',
              fit_score: typeof p.fit_score === 'number' ? p.fit_score : parseInt(p.fit_score) || 0,
              priority_tier: p.priority_tier || 'Cold',
              insight: p.insight || '',
              outreach_recommendation: p.outreach_recommendation || '',
            }))
          : [],
      }
    }

    return null
  } catch (e) {
    console.error('Failed to parse agent response:', e)
    return null
  }
}

// ─── Helper Components ───────────────────────────────────────────────────────

function ScoreRing({ score }: { score: number }) {
  const radius = 20
  const circumference = 2 * Math.PI * radius
  const progress = (score / 100) * circumference
  const color = score >= 80 ? 'hsl(160, 85%, 35%)' : score >= 60 ? 'hsl(45, 95%, 45%)' : 'hsl(0, 0%, 60%)'

  return (
    <div className="relative flex items-center justify-center flex-shrink-0" style={{ width: 54, height: 54 }}>
      <svg width="54" height="54" viewBox="0 0 54 54" className="-rotate-90">
        <circle cx="27" cy="27" r={radius} fill="none" stroke="hsl(160, 25%, 90%)" strokeWidth="4" />
        <circle cx="27" cy="27" r={radius} fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference - progress} />
      </svg>
      <span className="absolute text-sm font-semibold tracking-tight" style={{ color }}>{score}</span>
    </div>
  )
}

function TierBadge({ tier }: { tier: string }) {
  const normalized = (tier ?? '').toLowerCase()
  let classes = 'text-xs font-medium px-2.5 py-0.5 rounded-full '
  if (normalized.startsWith('hot')) {
    classes += 'bg-emerald-100 text-emerald-800 border border-emerald-200'
  } else if (normalized.startsWith('warm')) {
    classes += 'bg-amber-100 text-amber-800 border border-amber-200'
  } else {
    classes += 'bg-gray-100 text-gray-600 border border-gray-200'
  }
  return <span className={classes}>{tier || 'Unknown'}</span>
}

function LoadingCards() {
  return (
    <div className="space-y-4 mt-6">
      {[0, 1, 2].map((i) => (
        <Card key={i} className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-lg">
          <CardContent className="p-5">
            <div className="flex items-center gap-4">
              <Skeleton className="h-14 w-14 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-2/5" />
              </div>
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function ProgressStages({ stage }: { stage: number }) {
  const stages = [
    { label: 'Researching company...', icon: FiBriefcase },
    { label: 'Discovering contacts...', icon: FiUsers },
    { label: 'Scoring prospects...', icon: FiTarget },
  ]

  return (
    <div className="flex items-center justify-center gap-6 py-4">
      {stages.map((s, idx) => {
        const Icon = s.icon
        const isActive = idx === stage
        const isDone = idx < stage
        return (
          <div key={idx} className={`flex items-center gap-2 transition-all duration-500 ${isActive ? 'opacity-100 scale-105' : isDone ? 'opacity-60' : 'opacity-30'}`}>
            <div className={`flex items-center justify-center w-8 h-8 rounded-full ${isActive ? 'bg-primary text-primary-foreground animate-pulse' : isDone ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}`}>
              <Icon className="w-4 h-4" />
            </div>
            <span className={`text-sm font-medium tracking-tight ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>{s.label}</span>
          </div>
        )
      })}
    </div>
  )
}

function ProspectCard({ prospect, isExpanded, onToggle }: { prospect: Prospect; isExpanded: boolean; onToggle: () => void }) {
  return (
    <Card className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer" onClick={onToggle}>
      <CardContent className="p-5">
        <div className="flex items-start gap-4">
          <ScoreRing score={prospect.fit_score} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h3 className="text-base font-semibold tracking-tight text-foreground">{prospect.full_name}</h3>
              <TierBadge tier={prospect.priority_tier} />
            </div>
            <p className="text-sm text-muted-foreground mb-2 tracking-tight">{prospect.job_title}</p>
            <div className="flex items-center gap-4 flex-wrap text-xs text-muted-foreground">
              {prospect.email && (
                <a href={`mailto:${prospect.email}`} onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 hover:text-primary transition-colors">
                  <FiMail className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[180px]">{prospect.email}</span>
                </a>
              )}
              {prospect.phone && (
                <span className="flex items-center gap-1">
                  <FiPhone className="w-3.5 h-3.5" />
                  <span>{prospect.phone}</span>
                </span>
              )}
              {prospect.linkedin_url && (
                <a href={prospect.linkedin_url} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="flex items-center gap-1 text-[#0077B5] hover:opacity-80 transition-opacity">
                  <FaLinkedin className="w-3.5 h-3.5" />
                  <span>LinkedIn</span>
                </a>
              )}
            </div>
            {!isExpanded && prospect.insight && (
              <p className="text-xs text-muted-foreground mt-2 line-clamp-1">{prospect.insight}</p>
            )}
          </div>
          <div className="flex-shrink-0 text-muted-foreground mt-1">
            {isExpanded ? <FiChevronUp className="w-5 h-5" /> : <FiChevronDown className="w-5 h-5" />}
          </div>
        </div>

        {isExpanded && (
          <div className="mt-4 pt-4 border-t border-border/60 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-0.5">Department</p>
                <p className="text-sm font-medium">{prospect.department || 'N/A'}</p>
              </div>
              <div className="bg-secondary/50 rounded-lg p-3">
                <p className="text-xs text-muted-foreground mb-0.5">Seniority</p>
                <p className="text-sm font-medium">{prospect.seniority || 'N/A'}</p>
              </div>
            </div>
            {prospect.insight && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                  <FiZap className="w-3 h-3" /> Insight
                </p>
                <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(prospect.insight)}</div>
              </div>
            )}
            {prospect.outreach_recommendation && (
              <div className="bg-primary/5 border border-primary/10 rounded-lg p-3">
                <p className="text-xs font-medium text-primary mb-1 flex items-center gap-1">
                  <FiTarget className="w-3 h-3" /> Outreach Recommendation
                </p>
                <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(prospect.outreach_recommendation)}</div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function CompanyOverview({ data }: { data: ManagerResponse }) {
  return (
    <div className="space-y-4 mb-6">
      <Card className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl font-semibold tracking-tight">{data.company_name}</CardTitle>
            <Badge variant="outline" className="text-xs font-medium bg-primary/10 text-primary border-primary/20">
              {data.total_prospects} {data.total_prospects === 1 ? 'prospect' : 'prospects'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {data.company_summary && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wide">Company Summary</p>
              <div className="text-sm text-foreground leading-relaxed">{renderMarkdown(data.company_summary)}</div>
            </div>
          )}
          {data.overall_company_fit && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wide flex items-center gap-1">
                <FiTrendingUp className="w-3 h-3" /> Company Fit Assessment
              </p>
              <div className="text-sm text-foreground leading-relaxed bg-primary/5 border border-primary/10 rounded-lg p-3">
                {renderMarkdown(data.overall_company_fit)}
              </div>
            </div>
          )}
          {Array.isArray(data.key_buying_signals) && data.key_buying_signals.length > 0 && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide flex items-center gap-1">
                <FiActivity className="w-3 h-3" /> Key Buying Signals
              </p>
              <div className="flex flex-wrap gap-2">
                {data.key_buying_signals.map((signal, idx) => (
                  <Badge key={idx} variant="secondary" className="text-xs font-normal bg-secondary text-secondary-foreground border-0 px-3 py-1">
                    {signal}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function AgentInfoSection({ activeAgentId }: { activeAgentId: string | null }) {
  const agents = [
    { id: MANAGER_AGENT_ID, name: 'Prospect Research Manager', purpose: 'Orchestrates full research pipeline' },
    { id: COMPANY_RESEARCH_AGENT_ID, name: 'Company Research Agent', purpose: 'Deep company intelligence' },
    { id: CONTACT_DISCOVERY_AGENT_ID, name: 'Contact Discovery Agent', purpose: 'Finds key decision-makers' },
    { id: PROSPECT_SCORING_AGENT_ID, name: 'Prospect Scoring Agent', purpose: 'Scores & prioritizes prospects' },
  ]

  return (
    <Card className="bg-white/60 backdrop-blur-[16px] border border-white/20 shadow-sm">
      <CardContent className="p-3">
        <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-2">Agent Pipeline</p>
        <div className="space-y-1.5">
          {agents.map((agent) => {
            const isActive = activeAgentId === agent.id
            return (
              <div key={agent.id} className={`flex items-center gap-2 p-1.5 rounded-md transition-all duration-300 ${isActive ? 'bg-primary/10' : ''}`}>
                <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isActive ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30'}`} />
                <div className="min-w-0">
                  <p className={`text-[11px] font-medium truncate ${isActive ? 'text-primary' : 'text-foreground'}`}>{agent.name}</p>
                  <p className="text-[9px] text-muted-foreground truncate">{agent.purpose}</p>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function Page() {
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<ManagerResponse | null>(null)
  const [expandedCards, setExpandedCards] = useState<Record<number, boolean>>({})
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [showSample, setShowSample] = useState(false)
  const [loadingStage, setLoadingStage] = useState(0)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const inputRef = useRef<HTMLInputElement>(null)
  const stageIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const agentEvents = useLyzrAgentEvents(sessionId)

  // Load history from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) setHistory(parsed)
      }
    } catch (e) {
      console.error('Failed to load history:', e)
    }
  }, [])

  // Auto-focus search input
  useEffect(() => {
    if (inputRef.current) inputRef.current.focus()
  }, [])

  const saveHistory = useCallback((entry: HistoryEntry) => {
    setHistory((prev) => {
      const filtered = prev.filter((h) => h.companyName.toLowerCase() !== entry.companyName.toLowerCase())
      const updated = [entry, ...filtered].slice(0, 20)
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(updated))
      } catch (e) {
        console.error('Failed to save history:', e)
      }
      return updated
    })
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
    try {
      localStorage.removeItem(HISTORY_KEY)
    } catch (e) {
      console.error('Failed to clear history:', e)
    }
  }, [])

  const handleSearch = useCallback(async (companyName?: string) => {
    const query = companyName || searchQuery.trim()
    if (!query) return

    setLoading(true)
    setError(null)
    setResults(null)
    setExpandedCards({})
    setLoadingStage(0)
    setActiveAgentId(MANAGER_AGENT_ID)
    agentEvents.setProcessing(true)

    // Cycle through loading stages
    let stage = 0
    stageIntervalRef.current = setInterval(() => {
      stage = Math.min(stage + 1, 2)
      setLoadingStage(stage)
    }, 4000)

    try {
      const message = `Find prospects at ${query}. Research the company thoroughly, discover key contacts, and score each prospect for fit. Return results as structured JSON.`
      const result = await callAIAgent(message, MANAGER_AGENT_ID)

      if (stageIntervalRef.current) clearInterval(stageIntervalRef.current)

      if (result?.session_id) {
        setSessionId(result.session_id)
      }

      if (result?.success) {
        const parsed = parseAgentResponse(result)
        if (parsed) {
          setResults(parsed)
          saveHistory({
            companyName: parsed.company_name || query,
            timestamp: new Date().toISOString(),
            results: parsed,
          })
        } else {
          const textResponse = result?.response?.result?.text || result?.response?.message || ''
          if (textResponse) {
            setError('The agent returned a text response instead of structured data. Please try again or refine your query.')
          } else {
            setError('Could not parse agent response. The response format was unexpected.')
          }
        }
      } else {
        setError(result?.error || result?.response?.message || 'Failed to get results. Please try again.')
      }
    } catch (e) {
      if (stageIntervalRef.current) clearInterval(stageIntervalRef.current)
      setError(e instanceof Error ? e.message : 'An unexpected error occurred.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
      agentEvents.setProcessing(false)
    }
  }, [searchQuery, agentEvents, saveHistory])

  const loadFromHistory = useCallback((entry: HistoryEntry) => {
    setResults(entry.results)
    setSearchQuery(entry.companyName)
    setError(null)
    setExpandedCards({})
  }, [])

  const toggleCard = useCallback((index: number) => {
    setExpandedCards((prev) => ({ ...prev, [index]: !prev[index] }))
  }, [])

  // Display data: sample or real
  const displayData = showSample ? SAMPLE_DATA : results
  const sortedProspects = displayData
    ? [...(Array.isArray(displayData.prospects) ? displayData.prospects : [])].sort((a, b) => (b.fit_score ?? 0) - (a.fit_score ?? 0))
    : []

  const formatTimestamp = (ts: string) => {
    try {
      const d = new Date(ts)
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
    } catch {
      return ts
    }
  }

  return (
    <InlineErrorBoundary>
      <div className="min-h-screen text-foreground font-sans" style={{ backgroundImage: 'linear-gradient(135deg, hsl(160, 40%, 94%) 0%, hsl(180, 35%, 93%) 30%, hsl(160, 35%, 95%) 60%, hsl(140, 40%, 94%) 100%)' }}>
        <div className="flex min-h-screen">
          {/* ─── Sidebar ──────────────────────────────────────────────── */}
          <aside className={`${sidebarOpen ? 'w-[280px]' : 'w-0'} flex-shrink-0 transition-all duration-300 overflow-hidden`}>
            <div className="w-[280px] h-screen sticky top-0 flex flex-col bg-white/60 backdrop-blur-[16px] border-r border-white/20">
              {/* Sidebar Header */}
              <div className="p-5 pb-3">
                <div className="flex items-center gap-2.5 mb-1">
                  <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                    <FiTarget className="w-4 h-4 text-white" />
                  </div>
                  <h1 className="text-lg font-semibold tracking-tight text-foreground">ProspectIQ</h1>
                </div>
                <p className="text-xs text-muted-foreground tracking-tight">AI-powered prospect intelligence</p>
              </div>

              <Separator className="mx-4 w-auto" />

              {/* Search History */}
              <div className="flex-1 flex flex-col min-h-0 p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Recent Searches</p>
                  {history.length > 0 && (
                    <button onClick={clearHistory} className="text-xs text-muted-foreground hover:text-destructive transition-colors flex items-center gap-1" title="Clear history">
                      <FiTrash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <ScrollArea className="flex-1">
                  {history.length === 0 ? (
                    <div className="text-center py-8">
                      <FiClock className="w-6 h-6 mx-auto text-muted-foreground/40 mb-2" />
                      <p className="text-xs text-muted-foreground">No searches yet</p>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {history.map((entry, idx) => (
                        <button key={idx} onClick={() => loadFromHistory(entry)} className="w-full text-left p-2.5 rounded-lg hover:bg-secondary/60 transition-all duration-200 group">
                          <p className="text-sm font-medium text-foreground truncate group-hover:text-primary transition-colors">{entry.companyName}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5 flex items-center gap-1">
                            <FiClock className="w-2.5 h-2.5" />
                            {formatTimestamp(entry.timestamp)}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </div>

              {/* Agent Info */}
              <div className="p-4 pt-0">
                <AgentInfoSection activeAgentId={activeAgentId} />
              </div>
            </div>
          </aside>

          {/* ─── Main Content ─────────────────────────────────────────── */}
          <main className="flex-1 min-w-0">
            <div className="max-w-3xl mx-auto px-6 py-8">
              {/* Top Bar */}
              <div className="flex items-center justify-between mb-8">
                <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 rounded-lg hover:bg-white/40 text-muted-foreground transition-colors" title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}>
                  {sidebarOpen ? <FiX className="w-5 h-5" /> : <FiUsers className="w-5 h-5" />}
                </button>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">Sample Data</span>
                  <Switch checked={showSample} onCheckedChange={setShowSample} />
                </div>
              </div>

              {/* Search Bar */}
              <div className="mb-8">
                <div className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-xl rounded-2xl p-2 flex items-center gap-2">
                  <div className="flex-shrink-0 ml-3 text-muted-foreground">
                    <FiSearch className="w-5 h-5" />
                  </div>
                  <Input ref={inputRef} type="text" placeholder="Enter company name..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !loading) handleSearch() }} disabled={loading} className="flex-1 border-0 bg-transparent shadow-none focus-visible:ring-0 text-base placeholder:text-muted-foreground/60 h-12" />
                  <Button onClick={() => handleSearch()} disabled={loading || !searchQuery.trim()} className="h-11 px-6 rounded-xl font-medium tracking-tight text-sm shadow-md shadow-primary/20">
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <FiRefreshCw className="w-4 h-4 animate-spin" />
                        Searching...
                      </span>
                    ) : (
                      'Find Prospects'
                    )}
                  </Button>
                </div>
              </div>

              {/* Loading State */}
              {loading && (
                <div>
                  <ProgressStages stage={loadingStage} />
                  <LoadingCards />
                </div>
              )}

              {/* Error State */}
              {error && !loading && (
                <Card className="bg-destructive/5 border-destructive/20 shadow-md mb-6">
                  <CardContent className="p-4 flex items-start gap-3">
                    <FiAlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-destructive mb-1">Something went wrong</p>
                      <p className="text-xs text-muted-foreground">{error}</p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => handleSearch()} className="flex-shrink-0 text-xs">
                      <FiRefreshCw className="w-3 h-3 mr-1" /> Retry
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Results */}
              {!loading && displayData && (
                <div>
                  <CompanyOverview data={displayData} />

                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                      <FiUser className="w-3.5 h-3.5" />
                      Prospects ({sortedProspects.length})
                    </h2>
                    <div className="flex gap-1.5">
                      {['Hot', 'Warm', 'Cold'].map((tier) => {
                        const count = sortedProspects.filter((p) => (p.priority_tier ?? '').toLowerCase() === tier.toLowerCase()).length
                        if (count === 0) return null
                        return <TierBadge key={tier} tier={`${tier} (${count})`} />
                      })}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {sortedProspects.map((prospect, idx) => (
                      <ProspectCard key={idx} prospect={prospect} isExpanded={!!expandedCards[idx]} onToggle={() => toggleCard(idx)} />
                    ))}
                  </div>

                  {sortedProspects.length === 0 && (
                    <Card className="bg-white/75 backdrop-blur-[16px] border border-white/20 shadow-md">
                      <CardContent className="p-8 text-center">
                        <FiUsers className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
                        <p className="text-sm text-muted-foreground">No prospects were found for this company.</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Empty State */}
              {!loading && !displayData && !error && (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="w-20 h-20 rounded-full bg-white/60 backdrop-blur-[16px] border border-white/20 flex items-center justify-center mb-6 shadow-lg">
                    <FiSearch className="w-9 h-9 text-primary/60" />
                  </div>
                  <h2 className="text-lg font-semibold tracking-tight text-foreground mb-2">Discover Top Prospects</h2>
                  <p className="text-sm text-muted-foreground text-center max-w-sm leading-relaxed">Enter a company name to discover and score key decision-makers. Our AI agents research the company, find contacts, and rank them by fit.</p>
                </div>
              )}
            </div>
          </main>
        </div>

        {/* Agent Activity Panel */}
        <AgentActivityPanel
          isConnected={agentEvents.isConnected}
          events={agentEvents.events}
          thinkingEvents={agentEvents.thinkingEvents}
          lastThinkingMessage={agentEvents.lastThinkingMessage}
          activeAgentId={agentEvents.activeAgentId}
          activeAgentName={agentEvents.activeAgentName}
          isProcessing={agentEvents.isProcessing}
          className="fixed bottom-20 right-6 w-96 h-[500px] z-50"
        />
      </div>
    </InlineErrorBoundary>
  )
}
