import * as React from "react"
import { Briefcase, FolderKanban, LayoutDashboard, LogOut, Sparkles, User as UserIcon } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "@/app/AuthContext"
import { Alert } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/toast"
import { AppLayout } from "@/layouts/AppLayout"
import { ContentSection, PageContainer } from "@/layouts/PageContainer"
import type { NavItem } from "@/layouts/Sidebar"
import { ApiError, apiClient } from "@/services/apiClient"
import type { BrandSource, PracticeBrandData, SampleBusinessPreset } from "@/types/brand"

const EMPTY_BRAND: PracticeBrandData = {
  brand_name: "",
  brand_source: "fictional",
  business_type: "",
  industry: "",
  product_or_service: "",
  business_description: "",
  target_location: "",
  target_audience: "",
  main_business_objective: "",
  website_url: "",
  social_media_urls: {},
  positioning_statement: "",
  channels_json: [],
  competitors_json: [],
  brand_assets_json: [],
}

export function PracticeBrandPage() {
  const { logout } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [brand, setBrand] = React.useState<PracticeBrandData>(EMPTY_BRAND)
  const [samples, setSamples] = React.useState<SampleBusinessPreset[]>([])
  const [loading, setLoading] = React.useState(true)
  const [saving, setSaving] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    const load = async () => {
      setLoading(true)
      try {
        const [brandRes, samplesRes] = await Promise.all([
          apiClient.getPracticeBrand(),
          apiClient.getBrandSamples(),
        ])
        if (brandRes.practice_brand) setBrand(brandRes.practice_brand)
        setSamples(samplesRes.samples)
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Failed to load Practice Brand.")
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [])

  const applySample = (key: string) => {
    const found = samples.find((s) => s.key === key)
    if (!found) return
    setBrand({
      ...EMPTY_BRAND,
      ...found,
      brand_source: "platform_sample",
    })
    toast({ title: `Loaded sample: ${found.brand_name}`, variant: "default" })
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!brand.brand_name.trim()) {
      setError("Brand name is required.")
      return
    }
    setSaving(true)
    setError(null)
    try {
      const res = await apiClient.savePracticeBrand(brand)
      setBrand(res.practice_brand)
      toast({
        title: "Practice Brand saved",
        description: "Earlier module submissions remain preserved.",
        variant: "success",
      })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save brand.")
    } finally {
      setSaving(false)
    }
  }

  const navItems: NavItem[] = [
    { label: "Dashboard", to: "/dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: "Practice Brand", to: "/brand", icon: <Briefcase className="h-4 w-4" /> },
    { label: "Project Workspace", to: "/workspace", icon: <FolderKanban className="h-4 w-4" /> },
    { label: "My Profile", to: "/profile", icon: <UserIcon className="h-4 w-4" /> },
  ]

  return (
    <AppLayout
      navItems={navItems}
      breadcrumbs={[{ label: "Dashboard", to: "/dashboard" }, { label: "Practice Brand" }]}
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
        title="Practice Brand Profile"
        description="Configure one practice brand (fictional, your own idea, or a platform sample) to reuse across Modules 01–18."
      >
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            {error && <Alert variant="error">{error}</Alert>}

            <Alert variant="info" title="No Real Customer PII Required">
              Use a fictional business, your own idea, or pick a platform sample below. Editing your
              brand will never overwrite earlier submitted deliverables.
            </Alert>

            {samples.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4 text-blue-600" />
                    Quick-Start with a Platform Sample Business
                  </CardTitle>
                  <CardDescription>Optional: populate all fields from a curated sample.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  {samples.map((s) => (
                    <Button
                      key={s.key}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => applySample(s.key)}
                    >
                      {s.brand_name}
                    </Button>
                  ))}
                </CardContent>
              </Card>
            )}

            <div className="grid gap-6 md:grid-cols-2">
              <ContentSection title="Brand Overview & Offerings">
                <Card>
                  <CardContent className="space-y-4 pt-6">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Brand Source</label>
                      <Select
                        value={brand.brand_source}
                        onChange={(e) => setBrand({ ...brand, brand_source: e.target.value as BrandSource })}
                        options={[
                          { label: "Fictional Business", value: "fictional" },
                          { label: "My Own Business Idea", value: "own_idea" },
                          { label: "Platform Sample Business", value: "platform_sample" },
                        ]}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Brand Name *</label>
                      <Input
                        value={brand.brand_name}
                        placeholder="e.g., BrewBox Filter Cafe"
                        onChange={(e) => setBrand({ ...brand, brand_name: e.target.value })}
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Business Type</label>
                        <Input
                          value={brand.business_type}
                          placeholder="e.g., Local B2C / D2C / B2B"
                          onChange={(e) => setBrand({ ...brand, business_type: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Industry</label>
                        <Input
                          value={brand.industry}
                          placeholder="e.g., Food & Beverage"
                          onChange={(e) => setBrand({ ...brand, industry: e.target.value })}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Product or Service</label>
                      <Input
                        value={brand.product_or_service}
                        placeholder="What do you sell?"
                        onChange={(e) => setBrand({ ...brand, product_or_service: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Business Description</label>
                      <Textarea
                        value={brand.business_description}
                        placeholder="Short overview of your business..."
                        onChange={(e) => setBrand({ ...brand, business_description: e.target.value })}
                      />
                    </div>
                  </CardContent>
                </Card>
              </ContentSection>

              <ContentSection title="Audience, Objectives & Channels">
                <Card>
                  <CardContent className="space-y-4 pt-6">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Target Location</label>
                      <Input
                        value={brand.target_location}
                        placeholder="e.g., Bengaluru / Nationwide"
                        onChange={(e) => setBrand({ ...brand, target_location: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Target Audience</label>
                      <Textarea
                        value={brand.target_audience}
                        placeholder="Who is your ideal customer?"
                        onChange={(e) => setBrand({ ...brand, target_audience: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Main Business Objective</label>
                      <Input
                        value={brand.main_business_objective}
                        placeholder="e.g., 150 online orders in 90 days"
                        onChange={(e) => setBrand({ ...brand, main_business_objective: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-slate-700">Brand Positioning</label>
                      <Input
                        value={brand.positioning_statement}
                        placeholder="Why should customers choose you?"
                        onChange={(e) => setBrand({ ...brand, positioning_statement: e.target.value })}
                      />
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Website URL (Optional)</label>
                        <Input
                          type="url"
                          value={brand.website_url}
                          placeholder="https://..."
                          onChange={(e) => setBrand({ ...brand, website_url: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700">Instagram URL (Optional)</label>
                        <Input
                          type="url"
                          value={brand.social_media_urls?.instagram ?? ""}
                          placeholder="https://instagram.com/..."
                          onChange={(e) =>
                            setBrand({
                              ...brand,
                              social_media_urls: { ...brand.social_media_urls, instagram: e.target.value },
                            })
                          }
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {brand.channels_json.map((ch) => (
                        <Badge key={ch} variant="secondary">{ch}</Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </ContentSection>
            </div>

            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => navigate("/workspace")}>
                Open Project Workspace
              </Button>
              <Button type="submit" isLoading={saving} disabled={saving}>
                Save Practice Brand
              </Button>
            </div>
          </form>
        )}
      </PageContainer>
    </AppLayout>
  )
}
