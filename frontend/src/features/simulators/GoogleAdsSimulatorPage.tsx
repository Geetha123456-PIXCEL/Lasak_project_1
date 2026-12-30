import * as React from "react"
import { ArrowLeft, ArrowRight, Briefcase, FolderKanban, LayoutDashboard, LogOut, PlayCircle, Plus, Save, Trash2 } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useAuth } from "@/app/AuthContext"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { ProgressBar } from "@/components/ui/progress"
import { RadioGroup } from "@/components/ui/radio-group"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/components/ui/toast"
import { AppLayout } from "@/layouts/AppLayout"
import { PageContainer } from "@/layouts/PageContainer"
import type { NavItem } from "@/layouts/Sidebar"
import { ApiError, apiClient } from "@/services/apiClient"
import type { GoogleAdsCampaignState, GoogleAdsSimulationResult } from "@/types/simulator"

const STEP_TITLES = [
  "1. Campaign Objective",
  "2. Campaign Settings",
  "3. Location & Language",
  "4. Budget & Bidding",
  "5. Ad Groups",
  "6. Keywords",
  "7. Negative Keywords",
  "8. Responsive Search Ad",
  "9. Ad Assets",
  "10. Review Campaign",
  "11. Simulated Results",
]

const DEFAULT_STATE: GoogleAdsCampaignState = {
  current_step: 1,
  objective: "",
  campaign_name: "",
  practice_brand_name: "",
  campaign_type: "search",
  landing_page_url: "",
  target_location: "",
  language: "English",
  daily_budget: 500,
  duration_days: 30,
  bidding_strategy: "maximize_clicks",
  conversion_goal: "lead_form_submit",
  ad_groups: [{ name: "Core Offer", keywords: [] }],
  negative_keywords: [],
  responsive_search_ads: [{ headlines: ["", "", ""], descriptions: ["", ""] }],
  assets: { sitelinks: [], callouts: [] },
}

export function GoogleAdsSimulatorPage() {
  const { logout } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [state, setState] = React.useState<GoogleAdsCampaignState>(DEFAULT_STATE)
  const [step, setStep] = React.useState(1)
  const [result, setResult] = React.useState<GoogleAdsSimulationResult | null>(null)
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({})
  const [loading, setLoading] = React.useState(true)
  const [busy, setBusy] = React.useState(false)

  // Local input helpers
  const [newGroupName, setNewGroupName] = React.useState("")
  const [kwText, setKwText] = React.useState("")
  const [kwMatch, setKwMatch] = React.useState<"broad" | "phrase" | "exact">("phrase")
  const [negText, setNegText] = React.useState("")
  const [sitelinkText, setSitelinkText] = React.useState("")
  const [calloutText, setCalloutText] = React.useState("")

  React.useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const draft = await apiClient.getGoogleAdsDraft()
        const merged = { ...DEFAULT_STATE, ...draft.input_state }
        if (merged.ad_groups.length === 0) merged.ad_groups = [{ name: "Core Offer", keywords: [] }]
        if (merged.responsive_search_ads.length === 0) {
          merged.responsive_search_ads = [{ headlines: ["", "", ""], descriptions: ["", ""] }]
        }
        setState(merged)
        setStep(Math.min(11, Math.max(1, merged.current_step || 1)))
        setResult(draft.latest_result)
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  const saveStepState = async (nextStep: number, nextState: GoogleAdsCampaignState = state) => {
    try {
      await apiClient.saveGoogleAdsDraft({ ...nextState, current_step: nextStep })
    } catch {
      // Non-blocking auto-save
    }
  }

  const validateCurrentStep = (s: number): Record<string, string> => {
    const errs: Record<string, string> = {}
    if (s === 1 && !state.objective) errs.objective = "Select a campaign objective."
    if (s === 2) {
      if (!state.campaign_name.trim()) errs.campaign_name = "Campaign name is required."
      if (state.campaign_type !== "search") {
        errs.campaign_type = "Only Search campaigns are operational in V1."
      }
    }
    if (s === 3) {
      if (!state.target_location.trim()) errs.target_location = "Target location is required."
      if (!state.language.trim()) errs.language = "Language is required."
    }
    if (s === 4) {
      if (Number(state.daily_budget) <= 0) errs.daily_budget = "Daily budget must be positive."
      if (Number(state.duration_days) < 1) errs.duration_days = "Duration must be at least 1 day."
    }
    if (s === 5 && state.ad_groups.length === 0) errs.ad_groups = "Create at least one ad group."
    if (s === 6 && state.ad_groups.some((ag) => ag.keywords.length === 0)) {
      errs.keywords = "Every ad group must have at least one keyword."
    }
    if (s === 8) {
      const rsa = state.responsive_search_ads[0]
      const validH = rsa?.headlines.filter((h) => h.trim().length > 0 && h.length <= 30) ?? []
      const validD = rsa?.descriptions.filter((d) => d.trim().length > 0 && d.length <= 90) ?? []
      if (validH.length < 3) errs.headlines = "Provide at least 3 headlines (max 30 chars each)."
      if (validD.length < 2) errs.descriptions = "Provide at least 2 descriptions (max 90 chars each)."
    }
    return errs
  }

  const goNext = async () => {
    const errs = validateCurrentStep(step)
    setFieldErrors(errs)
    if (Object.keys(errs).length > 0) return
    const next = Math.min(10, step + 1)
    setStep(next)
    await saveStepState(next)
  }

  const goPrev = async () => {
    setFieldErrors({})
    const prev = Math.max(1, step - 1)
    setStep(prev)
    await saveStepState(prev)
  }

  const handleSubmitSimulation = async () => {
    setBusy(true)
    setFieldErrors({})
    try {
      const res = await apiClient.submitGoogleAdsSimulation({ ...state, current_step: 11 })
      setResult(res)
      setStep(11)
      toast({ title: "Search Campaign Simulated", variant: "success" })
    } catch (err) {
      if (err instanceof ApiError && err.data.validation_errors) {
        setFieldErrors(err.data.validation_errors as Record<string, string>)
      } else {
        setFieldErrors({ form: err instanceof ApiError ? err.message : "Simulation failed." })
      }
    } finally {
      setBusy(false)
    }
  }

  const navItems: NavItem[] = [
    { label: "Dashboard", to: "/dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "Search Simulator", to: "/simulators/google-ads", icon: <PlayCircle className="h-4 w-4" />, badge: "M06" },
    { label: "Practice Brand", to: "/brand", icon: <Briefcase className="h-4 w-4" /> },
    { label: "Project Workspace", to: "/workspace", icon: <FolderKanban className="h-4 w-4" /> },
  ]

  const totalKeywords = state.ad_groups.reduce((acc, g) => acc + g.keywords.length, 0)
  const rsa = state.responsive_search_ads[0] ?? { headlines: ["", "", ""], descriptions: ["", ""] }

  return (
    <AppLayout
      navItems={navItems}
      breadcrumbs={[{ label: "Dashboard", to: "/dashboard" }, { label: "Search Campaign Simulator" }]}
      headerActions={
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            await logout()
            navigate("/login", { replace: true })
          }}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      }
    >
      <PageContainer
        title="Paid Search Campaign Simulator"
        description="11-step educational Search campaign builder using deterministic simulated estimates."
        actions={
          <Button variant="outline" size="sm" onClick={() => void saveStepState(step)}>
            <Save className="h-4 w-4" />
            Save Draft
          </Button>
        }
      >
        <Alert variant="info" title="Educational Simulation Only">
          This simulator uses fictional campaign data and deterministic estimates. It does not connect
          to any live ad account or spend real money.
        </Alert>

        {loading ? (
          <Skeleton className="h-72 w-full" />
        ) : (
          <div className="space-y-6">
            <ProgressBar value={(step / 11) * 100} label={`Step ${step} of 11: ${STEP_TITLES[step - 1]}`} showValue />

            {fieldErrors.form && <Alert variant="error">{fieldErrors.form}</Alert>}

            <Card>
              <CardHeader>
                <CardTitle>{STEP_TITLES[step - 1]}</CardTitle>
                <CardDescription>Configure your Search campaign step by step.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {step === 1 && (
                  <div className="space-y-3">
                    <RadioGroup
                      name="objective"
                      value={state.objective}
                      onValueChange={(val) => setState({ ...state, objective: val })}
                      options={[
                        { value: "leads", label: "Leads", description: "Capture enquiries, form fills, and calls" },
                        { value: "sales", label: "Sales", description: "Drive online purchases or bookings" },
                        { value: "website_traffic", label: "Website Traffic", description: "Bring high-intent visitors to your site" },
                        { value: "brand_awareness", label: "Brand Awareness", description: "Maximize search visibility for your brand" },
                      ]}
                    />
                    {fieldErrors.objective && <p className="text-xs text-red-600">{fieldErrors.objective}</p>}
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1 block text-sm font-medium">Campaign Name *</label>
                      <Input
                        value={state.campaign_name}
                        error={fieldErrors.campaign_name}
                        placeholder="e.g., Search - Local Lead Generation"
                        onChange={(e) => setState({ ...state, campaign_name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">Practice Brand</label>
                      <Input
                        value={state.practice_brand_name}
                        placeholder="Your practice brand name"
                        onChange={(e) => setState({ ...state, practice_brand_name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">Campaign Type</label>
                      <Select
                        value={state.campaign_type}
                        error={fieldErrors.campaign_type}
                        onChange={(e) => setState({ ...state, campaign_type: e.target.value })}
                        options={[
                          { label: "Search Campaign (Operational in V1)", value: "search" },
                          { label: "Display Campaign (Educational Concept Only)", value: "display", disabled: true },
                          { label: "Video Campaign (Educational Concept Only)", value: "video", disabled: true },
                          { label: "Shopping Campaign (Educational Concept Only)", value: "shopping", disabled: true },
                          { label: "App Campaign (Educational Concept Only)", value: "app", disabled: true },
                          { label: "Performance Max (Educational Concept Only)", value: "performance_max", disabled: true },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">Landing Page URL (Optional)</label>
                      <Input
                        type="url"
                        value={state.landing_page_url}
                        placeholder="https://example.com/offer"
                        onChange={(e) => setState({ ...state, landing_page_url: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium">Target Location *</label>
                      <Input
                        value={state.target_location}
                        error={fieldErrors.target_location}
                        placeholder="e.g., Bengaluru (10 km radius)"
                        onChange={(e) => setState({ ...state, target_location: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">Language *</label>
                      <Input
                        value={state.language}
                        error={fieldErrors.language}
                        onChange={(e) => setState({ ...state, language: e.target.value })}
                      />
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium">Daily Budget (INR) *</label>
                      <Input
                        type="number"
                        min={1}
                        value={state.daily_budget}
                        error={fieldErrors.daily_budget}
                        onChange={(e) => setState({ ...state, daily_budget: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">Duration (Days) *</label>
                      <Input
                        type="number"
                        min={1}
                        max={365}
                        value={state.duration_days}
                        error={fieldErrors.duration_days}
                        onChange={(e) => setState({ ...state, duration_days: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">Bidding Strategy</label>
                      <Select
                        value={state.bidding_strategy}
                        onChange={(e) => setState({ ...state, bidding_strategy: e.target.value })}
                        options={[
                          { label: "Maximize Clicks", value: "maximize_clicks" },
                          { label: "Maximize Conversions", value: "maximize_conversions" },
                          { label: "Target CPA", value: "target_cpa" },
                          { label: "Manual CPC", value: "manual_cpc" },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">Conversion Goal</label>
                      <Select
                        value={state.conversion_goal}
                        onChange={(e) => setState({ ...state, conversion_goal: e.target.value })}
                        options={[
                          { label: "Lead Form Submission", value: "lead_form_submit" },
                          { label: "Phone Call / WhatsApp Click", value: "call_click" },
                          { label: "Purchase / Booking", value: "purchase" },
                        ]}
                      />
                    </div>
                  </div>
                )}

                {step === 5 && (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        value={newGroupName}
                        placeholder="New ad group name (e.g., Teeth Whitening)"
                        onChange={(e) => setNewGroupName(e.target.value)}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          if (!newGroupName.trim()) return
                          setState({
                            ...state,
                            ad_groups: [...state.ad_groups, { name: newGroupName.trim(), keywords: [] }],
                          })
                          setNewGroupName("")
                        }}
                      >
                        <Plus className="h-4 w-4" />
                        Add Group
                      </Button>
                    </div>
                    {fieldErrors.ad_groups && <p className="text-xs text-red-600">{fieldErrors.ad_groups}</p>}
                    <div className="space-y-2">
                      {state.ad_groups.map((ag, idx) => (
                        <div key={idx} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                          <span className="font-medium">{ag.name} ({ag.keywords.length} keywords)</span>
                          {state.ad_groups.length > 1 && (
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              onClick={() =>
                                setState({ ...state, ad_groups: state.ad_groups.filter((_, i) => i !== idx) })
                              }
                            >
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {step === 6 && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-2">
                      <div className="min-w-48 flex-1">
                        <Input
                          value={kwText}
                          placeholder="Add keyword for first ad group..."
                          onChange={(e) => setKwText(e.target.value)}
                        />
                      </div>
                      <div className="w-36">
                        <Select
                          value={kwMatch}
                          onChange={(e) => setKwMatch(e.target.value as "broad" | "phrase" | "exact")}
                          options={[
                            { label: "Broad", value: "broad" },
                            { label: "Phrase", value: "phrase" },
                            { label: "Exact", value: "exact" },
                          ]}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          if (!kwText.trim()) return
                          const updated = [...state.ad_groups]
                          updated[0] = {
                            ...updated[0],
                            keywords: [...updated[0].keywords, { text: kwText.trim(), match_type: kwMatch }],
                          }
                          setState({ ...state, ad_groups: updated })
                          setKwText("")
                        }}
                      >
                        Add Keyword
                      </Button>
                    </div>
                    {fieldErrors.keywords && <p className="text-xs text-red-600">{fieldErrors.keywords}</p>}
                    <div className="flex flex-wrap gap-2">
                      {state.ad_groups[0]?.keywords.map((k, i) => (
                        <Badge key={i} variant="secondary">
                          {k.match_type === "exact" ? `[${k.text}]` : k.match_type === "phrase" ? `"${k.text}"` : k.text}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {step === 7 && (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        value={negText}
                        placeholder="Add negative keyword (e.g., free, jobs, pdf)"
                        onChange={(e) => setNegText(e.target.value)}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          if (!negText.trim()) return
                          setState({
                            ...state,
                            negative_keywords: [...state.negative_keywords, negText.trim()],
                          })
                          setNegText("")
                        }}
                      >
                        Add Negative
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {state.negative_keywords.map((n, i) => (
                        <Badge key={i} variant="outline">-{n}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {step === 8 && (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <p className="text-sm font-medium">Headlines (min 3, max 30 chars each)</p>
                      {rsa.headlines.map((h, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <Input
                            value={h}
                            maxLength={30}
                            placeholder={`Headline ${i + 1}`}
                            onChange={(e) => {
                              const nextH = [...rsa.headlines]
                              nextH[i] = e.target.value
                              setState({
                                ...state,
                                responsive_search_ads: [{ ...rsa, headlines: nextH }],
                              })
                            }}
                          />
                          <span className="w-12 text-xs text-slate-400">{h.length}/30</span>
                        </div>
                      ))}
                      {fieldErrors.headlines && <p className="text-xs text-red-600">{fieldErrors.headlines}</p>}
                    </div>

                    <div className="space-y-2">
                      <p className="text-sm font-medium">Descriptions (min 2, max 90 chars each)</p>
                      {rsa.descriptions.map((d, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <Input
                            value={d}
                            maxLength={90}
                            placeholder={`Description ${i + 1}`}
                            onChange={(e) => {
                              const nextD = [...rsa.descriptions]
                              nextD[i] = e.target.value
                              setState({
                                ...state,
                                responsive_search_ads: [{ ...rsa, descriptions: nextD }],
                              })
                            }}
                          />
                          <span className="w-12 text-xs text-slate-400">{d.length}/90</span>
                        </div>
                      ))}
                      {fieldErrors.descriptions && <p className="text-xs text-red-600">{fieldErrors.descriptions}</p>}
                    </div>
                  </div>
                )}

                {step === 9 && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="block text-sm font-medium">Sitelink Assets</label>
                      <div className="flex gap-2">
                        <Input
                          value={sitelinkText}
                          placeholder="e.g., Book Free Demo"
                          onChange={(e) => setSitelinkText(e.target.value)}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            if (!sitelinkText.trim()) return
                            setState({
                              ...state,
                              assets: { ...state.assets, sitelinks: [...state.assets.sitelinks, sitelinkText.trim()] },
                            })
                            setSitelinkText("")
                          }}
                        >
                          Add
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {state.assets.sitelinks.map((s, i) => <Badge key={i} variant="secondary">{s}</Badge>)}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="block text-sm font-medium">Callout Assets</label>
                      <div className="flex gap-2">
                        <Input
                          value={calloutText}
                          placeholder="e.g., Same-Day Service"
                          onChange={(e) => setCalloutText(e.target.value)}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            if (!calloutText.trim()) return
                            setState({
                              ...state,
                              assets: { ...state.assets, callouts: [...state.assets.callouts, calloutText.trim()] },
                            })
                            setCalloutText("")
                          }}
                        >
                          Add
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {state.assets.callouts.map((c, i) => <Badge key={i} variant="secondary">{c}</Badge>)}
                      </div>
                    </div>
                  </div>
                )}

                {step === 10 && (
                  <div className="space-y-4">
                    <div className="grid gap-3 rounded-lg border bg-slate-50 p-4 text-sm sm:grid-cols-2">
                      <p><span className="font-medium">Campaign:</span> {state.campaign_name}</p>
                      <p><span className="font-medium">Objective:</span> {state.objective}</p>
                      <p><span className="font-medium">Budget:</span> INR {state.daily_budget}/day × {state.duration_days} days</p>
                      <p><span className="font-medium">Bidding:</span> {state.bidding_strategy}</p>
                      <p><span className="font-medium">Conversion Goal:</span> {state.conversion_goal}</p>
                      <p><span className="font-medium">Ad Groups:</span> {state.ad_groups.length}</p>
                      <p><span className="font-medium">Keywords:</span> {totalKeywords}</p>
                      <p><span className="font-medium">Negative Keywords:</span> {state.negative_keywords.length}</p>
                      <p><span className="font-medium">RSA Headlines / Descriptions:</span> {rsa.headlines.filter(Boolean).length} / {rsa.descriptions.filter(Boolean).length}</p>
                      <p><span className="font-medium">Assets:</span> {state.assets.sitelinks.length + state.assets.callouts.length}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => setStep(2)}>Edit Settings</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => setStep(6)}>Edit Keywords</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => setStep(8)}>Edit RSA</Button>
                    </div>
                  </div>
                )}

                {step === 11 && result && (
                  <div className="space-y-5">
                    <Alert variant="success" title={`Simulated Run #${result.run_number} Complete`}>
                      {result.output_data.disclaimer}
                    </Alert>
                    <div className="grid gap-3 sm:grid-cols-4">
                      <Card><CardHeader className="p-3"><CardDescription>Est. Impressions</CardDescription><CardTitle>{result.output_data.metrics.estimated_impressions}</CardTitle></CardHeader></Card>
                      <Card><CardHeader className="p-3"><CardDescription>Est. Clicks</CardDescription><CardTitle>{result.output_data.metrics.estimated_clicks}</CardTitle></CardHeader></Card>
                      <Card><CardHeader className="p-3"><CardDescription>Est. Conversions</CardDescription><CardTitle>{result.output_data.metrics.estimated_conversions}</CardTitle></CardHeader></Card>
                      <Card><CardHeader className="p-3"><CardDescription>Est. CPA (INR)</CardDescription><CardTitle>{result.output_data.metrics.estimated_cpa}</CardTitle></CardHeader></Card>
                    </div>
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={[
                            { metric: "Clicks", value: result.output_data.metrics.estimated_clicks },
                            { metric: "Conversions", value: result.output_data.metrics.estimated_conversions },
                          ]}
                        >
                          <XAxis dataKey="metric" />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="value" fill="#2563eb" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                <div className="flex justify-between border-t border-slate-200 pt-4">
                  <Button type="button" variant="outline" onClick={() => void goPrev()} disabled={step === 1 || busy}>
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  {step < 10 ? (
                    <Button type="button" onClick={() => void goNext()} disabled={busy}>
                      Continue
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : step === 10 ? (
                    <Button type="button" onClick={() => void handleSubmitSimulation()} isLoading={busy} disabled={busy}>
                      Submit Campaign for Simulation
                    </Button>
                  ) : (
                    <Button type="button" variant="outline" onClick={() => setStep(10)}>
                      Adjust Campaign
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </PageContainer>
    </AppLayout>
  )
}
